// DatasetModal.jsx

import { useState, useRef, useCallback } from "react";
import employees from "../data/employees";

// ---- parsers ----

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

function parseJSON(text) {
  // clean up common issues — trailing commas, smart quotes
  const cleaned = text
    .replace(/,\s*([}\]])/g, "$1") // remove trailing commas
    .replace(/[\u2018\u2019]/g, "'") // smart single quotes
    .replace(/[\u201C\u201D]/g, '"'); // smart double quotes

  const parsed = JSON.parse(cleaned);
  if (Array.isArray(parsed)) return parsed;
  const key = Object.keys(parsed).find((k) => Array.isArray(parsed[k]));
  if (key) return parsed[key];
  throw new Error("No data array found in JSON");
}

function extractJSONFromText(rawText) {
  // PDF text can have line breaks inside JSON — normalize first
  const text = rawText.replace(/\n/g, " ").replace(/\s+/g, " ");

  const candidates = [];

  // find all [ { ... } ] blocks — these are JSON arrays of objects
  const arrayRe = /\[\s*\{.+?\}\s*\]/g;
  for (const m of text.matchAll(arrayRe)) candidates.push(m[0]);

  // find { "key" : [ ... ] } wrapper objects
  const objRe = /\{\s*"[^"]+"\s*:\s*\[.+?\]\s*\}/g;
  for (const m of text.matchAll(objRe)) candidates.push(m[0]);

  // try each candidate — return first one that actually parses
  for (const c of candidates) {
    try {
      const result = parseJSON(c);
      if (Array.isArray(result) && result.length > 0) return result;
    } catch {
      continue;
    }
  }

  return null;
}

// uses PDF.js to properly extract text from each page
// pdfjs-dist needs: npm install pdfjs-dist
async function parsePDF(file) {
  let pdfjsLib;

  try {
    pdfjsLib = await import("pdfjs-dist");
  } catch {
    throw new Error(
      "PDF support needs one extra step: run  npm install pdfjs-dist  then restart the dev server",
    );
  }

  // point worker to the bundled file — vite handles this
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/build/pdf.worker.min.mjs",
    import.meta.url,
  ).toString();

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

  // extract text from every page and join it all
  let fullText = "";
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    // join items with space — keeps words from running together
    fullText += content.items.map((item) => item.str).join(" ") + "\n";
  }

  const result = extractJSONFromText(fullText);
  if (result) return result;

  // last resort — maybe the whole text IS valid JSON
  try {
    return parseJSON(fullText.trim());
  } catch {
    throw new Error(
      "Could not find structured data in this PDF. " +
        "Make sure the PDF was generated from JSON or has a data table. " +
        "For best results use JSON or CSV format directly.",
    );
  }
}

async function parseXLSX(file) {
  try {
    const XLSX = await import("xlsx");
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: "array" });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = XLSX.utils.sheet_to_json(sheet);
    if (!data.length) throw new Error("Sheet appears to be empty");
    return data;
  } catch (err) {
    if (
      err.message.includes("Cannot find module") ||
      err.message.includes("Failed to resolve")
    ) {
      throw new Error("XLSX needs: npm install xlsx  then restart the server");
    }
    throw err;
  }
}

// ---- SampleCard ----

function SampleCard({ onSelect, isSelected }) {
  return (
    <div
      className={`ds-card ${isSelected ? "ds-card--selected" : ""}`}
      onClick={onSelect}
    >
      <div className="ds-card-icon">
        <svg
          width="20"
          height="20"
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
      <h3 className="ds-card-title">Sample Dataset</h3>
      <p className="ds-card-desc">
        Built-in employee data — 20 records across Engineering, Marketing,
        Sales, HR and Finance. Ready to go.
      </p>
      <div className="ds-card-meta">
        <span className="ds-meta-tag">20 rows</span>
        <span className="ds-meta-tag">13 columns</span>
        <span className="ds-meta-tag ds-meta-tag--green">Ready</span>
      </div>
      {isSelected && <div className="ds-card-check">✓</div>}
    </div>
  );
}

// ---- UploadCard ----

function UploadCard({ onFileParsed, isSelected }) {
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fileName, setFileName] = useState(null);
  const [fileError, setFileError] = useState(null);
  const inputRef = useRef();

  async function processFile(file) {
    setLoading(true);
    setFileError(null);
    setFileName(null);
    const ext = file.name.split(".").pop().toLowerCase();

    try {
      let parsed = [];
      if (ext === "json") {
        parsed = parseJSON(await file.text());
      } else if (ext === "csv") {
        parsed = parseCSV(await file.text());
      } else if (ext === "pdf") {
        parsed = await parsePDF(file);
      } else if (ext === "xlsx" || ext === "xls") {
        parsed = await parseXLSX(file);
      } else {
        throw new Error(`".${ext}" not supported. Use JSON, CSV, PDF or XLSX.`);
      }

      if (!parsed.length) throw new Error("File parsed but found 0 rows");
      setFileName(file.name);
      onFileParsed(parsed, file.name);
    } catch (err) {
      setFileError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }, []);

  return (
    <div
      className={`ds-card ds-card--upload ${isSelected ? "ds-card--selected" : ""} ${dragging ? "ds-card--dragging" : ""}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      onClick={() => !loading && inputRef.current.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".json,.csv,.pdf,.xlsx,.xls"
        style={{ display: "none" }}
        onChange={(e) => {
          if (e.target.files[0]) processFile(e.target.files[0]);
          e.target.value = "";
        }}
      />

      <div className="ds-card-icon">
        {loading ? (
          <div className="ds-spinner" />
        ) : (
          <svg
            width="20"
            height="20"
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

      <h3 className="ds-card-title">
        {loading
          ? "Reading file..."
          : dragging
            ? "Drop it!"
            : "Upload Your Dataset"}
      </h3>

      {fileError ? (
        <p className="ds-card-error">⚠ {fileError}</p>
      ) : (
        <p className="ds-card-desc">
          {fileName
            ? `✓ ${fileName} loaded`
            : "Drag & drop or click to browse. Works with any tabular dataset."}
        </p>
      )}

      <div className="ds-card-meta">
        <span className="ds-meta-tag">JSON</span>
        <span className="ds-meta-tag">CSV</span>
        <span className="ds-meta-tag">PDF</span>
        <span className="ds-meta-tag">XLSX</span>
      </div>

      {isSelected && !fileError && <div className="ds-card-check">✓</div>}
    </div>
  );
}

// ---- PreviewTable ----

function PreviewTable({ data }) {
  if (!data || !data.length) return null;
  const allCols = Object.keys(data[0]);
  const cols = allCols.slice(0, 6);
  const hiddenCols = allCols.length - 6;
  const rows = data.slice(0, 5);

  return (
    <div className="preview-wrap">
      <div className="preview-header">
        <span className="preview-title">Data Preview</span>
        <span className="preview-meta">
          {data.length} rows · {allCols.length} columns
        </span>
      </div>
      <div className="preview-table-wrap">
        <table className="preview-table">
          <thead>
            <tr>
              {cols.map((col) => (
                <th key={col}>{col}</th>
              ))}
              {hiddenCols > 0 && (
                <th className="preview-more-col">+{hiddenCols} cols</th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                {cols.map((col) => (
                  <td key={col}>
                    {Array.isArray(row[col])
                      ? row[col].join(", ")
                      : String(row[col] ?? "—")}
                  </td>
                ))}
                {hiddenCols > 0 && <td className="preview-more-col">…</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data.length > 5 && (
        <p className="preview-footer">Showing 5 of {data.length} rows</p>
      )}
    </div>
  );
}

// ---- Main Modal ----

function DatasetModal({ isOpen, onClose, onConfirm, isWelcome }) {
  const [mode, setMode] = useState(null);
  const [uploadedData, setUploadedData] = useState(null);
  const [uploadedName, setUploadedName] = useState(null);

  if (!isOpen) return null;

  function handleFileParsed(data, name) {
    setUploadedData(data);
    setUploadedName(name);
    setMode("upload");
  }

  function handleConfirm() {
    if (mode === "sample") onConfirm(employees, "Sample Dataset");
    else if (mode === "upload" && uploadedData)
      onConfirm(uploadedData, uploadedName);
    onClose();
  }

  const previewData = mode === "sample" ? employees : uploadedData;
  const canConfirm = mode === "sample" || (mode === "upload" && uploadedData);

  return (
    <div
      className="modal-overlay"
      onClick={(e) => !isWelcome && e.target === e.currentTarget && onClose()}
    >
      <div className="modal">
        <div className="modal-head">
          <div>
            {isWelcome ? (
              <>
                <p className="modal-welcome-label">Welcome to</p>
                <h2 className="modal-title">FactWise Employee Dashboard</h2>
                <p className="modal-sub">
                  Choose a dataset to get started — you can switch anytime from
                  the header.
                </p>
              </>
            ) : (
              <>
                <h2 className="modal-title">Switch Dataset</h2>
                <p className="modal-sub">
                  Select built-in data or upload your own
                </p>
              </>
            )}
          </div>
          {!isWelcome && (
            <button className="modal-close" onClick={onClose}>
              ✕
            </button>
          )}
        </div>

        <div className="ds-cards-row">
          <SampleCard
            onSelect={() => setMode("sample")}
            isSelected={mode === "sample"}
          />
          <UploadCard
            onFileParsed={handleFileParsed}
            isSelected={mode === "upload"}
          />
        </div>

        {previewData && <PreviewTable data={previewData} />}

        <div className="modal-footer">
          {!isWelcome && (
            <button className="modal-cancel" onClick={onClose}>
              Cancel
            </button>
          )}
          <button
            className={`modal-confirm ${!canConfirm ? "modal-confirm--disabled" : ""}`}
            onClick={handleConfirm}
            disabled={!canConfirm}
          >
            {isWelcome ? "Open Dashboard →" : "Load into Dashboard →"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default DatasetModal;
