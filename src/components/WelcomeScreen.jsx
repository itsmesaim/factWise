// WelcomeScreen.jsx
// shown on first load — full screen, not a modal

import { useState, useRef, useCallback } from "react";
import employees from "../data/employees";

// reusing the same parsers from DatasetModal
async function parseJSON(text) {
  const cleaned = text.replace(/,\s*([}\]])/g, "$1");
  const parsed = JSON.parse(cleaned);
  if (Array.isArray(parsed)) return parsed;
  const key = Object.keys(parsed).find((k) => Array.isArray(parsed[k]));
  if (key) return parsed[key];
  throw new Error("No data array found in JSON");
}

function parseCSV(text) {
  const lines = text
    .trim()
    .split("\n")
    .filter((l) => l.trim());
  if (lines.length < 2) throw new Error("CSV has no data rows");
  const headers = lines[0]
    .split(",")
    .map((h) => h.trim().replace(/^"|"$/g, ""));
  return lines.slice(1).map((line, i) => {
    const values = line.match(/(".*?"|[^,]+)(?=,|$)/g) || [];
    const obj = { _rowId: i + 1 };
    headers.forEach((h, idx) => {
      const raw = (values[idx] || "").replace(/^"|"$/g, "").trim();
      obj[h] = raw === "" ? "" : isNaN(raw) ? raw : Number(raw);
    });
    return obj;
  });
}

async function parsePDF(file) {
  let pdfjsLib;
  try {
    pdfjsLib = await import("pdfjs-dist");
  } catch {
    throw new Error("PDF needs: npm install pdfjs-dist");
  }
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url,
  ).toString();

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  let fullText = "";
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    fullText += content.items.map((item) => item.str).join(" ") + "\n";
  }

  const text = fullText.replace(/\n/g, " ").replace(/\s+/g, " ");
  const arrayRe = /\[\s*\{.+?\}\s*\]/g;
  for (const m of text.matchAll(arrayRe)) {
    try {
      const r = await parseJSON(m[0]);
      if (r.length) return r;
    } catch {
      continue;
    }
  }
  throw new Error("No structured data found in PDF. Try JSON or CSV.");
}

async function parseXLSX(file) {
  try {
    const XLSX = await import("xlsx");
    const workbook = XLSX.read(await file.arrayBuffer(), { type: "array" });
    const data = XLSX.utils.sheet_to_json(
      workbook.Sheets[workbook.SheetNames[0]],
    );
    if (!data.length) throw new Error("Sheet is empty");
    return data;
  } catch (err) {
    if (err.message.includes("Cannot find module"))
      throw new Error("XLSX needs: npm install xlsx");
    throw err;
  }
}

// small stat pill shown on the sample card
function StatPill({ value, label }) {
  return (
    <div className="wc-stat">
      <span className="wc-stat-value">{value}</span>
      <span className="wc-stat-label">{label}</span>
    </div>
  );
}

function WelcomeScreen({ onConfirm }) {
  const [uploadState, setUploadState] = useState("idle"); // idle | loading | error | success
  const [uploadError, setUploadError] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [exiting, setExiting] = useState(false);
  const fileInputRef = useRef();

  function handleSample() {
    setExiting(true);
    // slight delay so exit animation plays
    setTimeout(() => onConfirm(employees, "Sample Dataset"), 400);
  }

  async function processFile(file) {
    setUploadState("loading");
    setUploadError(null);
    const ext = file.name.split(".").pop().toLowerCase();
    try {
      let parsed = [];
      if (ext === "json") parsed = await parseJSON(await file.text());
      else if (ext === "csv") parsed = parseCSV(await file.text());
      else if (ext === "pdf") parsed = await parsePDF(file);
      else if (ext === "xlsx" || ext === "xls") parsed = await parseXLSX(file);
      else throw new Error(`".${ext}" not supported`);

      if (!parsed.length) throw new Error("File has no rows");

      setUploadState("success");
      setTimeout(() => {
        setExiting(true);
        setTimeout(() => onConfirm(parsed, file.name), 400);
      }, 600);
    } catch (err) {
      setUploadState("error");
      setUploadError(err.message);
    }
  }

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }, []);

  return (
    <div className={`wc-root ${exiting ? "wc-exit" : ""}`}>
      {/* subtle dot grid background */}
      <div className="wc-bg-grid" />

      {/* top glow */}
      <div className="wc-glow" />

      <div className="wc-inner">
        {/* brand */}
        <div className="wc-brand">
          <span className="wc-brand-dot" />
          <span className="wc-brand-name">FactWise</span>
        </div>

        {/* headline */}
        <h1 className="wc-headline">
          Your People,
          <br />
          <span className="wc-headline-accent">Clear as Data.</span>
        </h1>
        <p className="wc-sub">
          A powerful employee dashboard built on AG Grid — sort, filter, search
          and export your workforce data effortlessly.
        </p>

        {/* two option cards */}
        <div className="wc-cards">
          {/* sample data card */}
          <div className="wc-card wc-card--sample" onClick={handleSample}>
            <div className="wc-card-top">
              <div className="wc-card-icon">
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
              <span className="wc-card-badge">Recommended</span>
            </div>

            <h2 className="wc-card-title">Use Sample Dataset</h2>
            <p className="wc-card-desc">
              Explore with a built-in employee dataset. No upload needed — jump
              straight into the dashboard.
            </p>

            <div className="wc-stats-row">
              <StatPill value="20" label="Employees" />
              <StatPill value="5" label="Departments" />
              <StatPill value="13" label="Columns" />
            </div>

            <div className="wc-card-cta">Get Started →</div>
          </div>

          {/* upload card */}
          <div
            className={`wc-card wc-card--upload ${dragging ? "wc-card--dragging" : ""} ${uploadState === "error" ? "wc-card--error" : ""} ${uploadState === "success" ? "wc-card--success" : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            onClick={() =>
              uploadState === "loading" ? null : fileInputRef.current.click()
            }
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.csv,.pdf,.xlsx,.xls"
              style={{ display: "none" }}
              onChange={(e) => {
                if (e.target.files[0]) processFile(e.target.files[0]);
                e.target.value = "";
              }}
            />

            <div className="wc-card-top">
              <div className="wc-card-icon wc-card-icon--upload">
                {uploadState === "loading" && <div className="wc-spinner" />}
                {uploadState === "success" && (
                  <span className="wc-success-icon">✓</span>
                )}
                {(uploadState === "idle" || uploadState === "error") && (
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  >
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" y1="3" x2="12" y2="15" />
                  </svg>
                )}
              </div>
            </div>

            <h2 className="wc-card-title">
              {uploadState === "loading" && "Reading file..."}
              {uploadState === "success" && "Got it! Loading..."}
              {uploadState === "error" && "Something went wrong"}
              {uploadState === "idle" &&
                (dragging ? "Drop it here!" : "Upload Your Dataset")}
            </h2>

            <p className="wc-card-desc">
              {uploadState === "error"
                ? uploadError
                : "Drag & drop or click to browse. Works with any tabular dataset you have."}
            </p>

            <div className="wc-formats">
              {["JSON", "CSV", "PDF", "XLSX"].map((f) => (
                <span key={f} className="wc-format-tag">
                  {f}
                </span>
              ))}
            </div>

            {uploadState === "idle" && (
              <div className="wc-card-cta wc-card-cta--secondary">
                Browse Files →
              </div>
            )}
            {uploadState === "error" && (
              <div
                className="wc-card-cta wc-card-cta--retry"
                onClick={(e) => {
                  e.stopPropagation();
                  setUploadState("idle");
                  setUploadError(null);
                }}
              >
                Try Again
              </div>
            )}
          </div>
        </div>

        {/* footer */}
        <p className="wc-footer">Built with React · AG Grid · Vite</p>
      </div>
    </div>
  );
}

export default WelcomeScreen;
