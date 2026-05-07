// EmployeeGrid.jsx
// using ag-grid v33+ Theming API — no CSS imports, no legacy mode

import { useRef, useState, useCallback, useMemo } from "react";
import { AgGridReact } from "ag-grid-react";
import {
  ModuleRegistry,
  AllCommunityModule,
  themeQuartz,
  colorSchemeDark,
} from "ag-grid-community";

ModuleRegistry.registerModules([AllCommunityModule]);

// custom dark grid theme using the new Theming API
// themeQuartz is the base, colorSchemeDark flips it to dark, withParams customises it
const darkGridTheme = themeQuartz.withPart(colorSchemeDark).withParams({
  backgroundColor: "#1C2128",
  foregroundColor: "#E6EDF3",
  headerBackgroundColor: "#161B22",
  headerTextColor: "#7D8590",
  borderColor: "#30363D",
  rowHoverColor: "#21262D",
  oddRowBackgroundColor: "#1A1F27",
  accentColor: "#0FA47F",
  fontFamily: "Poppins, sans-serif",
  fontSize: 13,
  rowBorder: true,
  columnBorder: false,
});

// --- Cell Renderers ---

function SalaryCellRenderer({ value }) {
  if (!value && value !== 0) return <span className="mono-value">—</span>;
  const formatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
  return <span className="mono-value">{formatted}</span>;
}

function RatingCellRenderer({ value }) {
  if (!value) return null;
  const percent = (value / 5) * 100;
  const barColor =
    value >= 4.5 ? "#0FA47F" : value >= 4.0 ? "#3DB88A" : "#484F58";
  return (
    <div className="rating-cell">
      <span className="mono-value">{Number(value).toFixed(1)}</span>
      <div className="rating-bar-bg">
        <div
          className="rating-bar-fill"
          style={{ width: `${percent}%`, backgroundColor: barColor }}
        />
      </div>
    </div>
  );
}

function StatusCellRenderer({ value }) {
  const isActive = value === true || value === "true" || value === 1;
  return (
    <span className={`badge ${isActive ? "badge-active" : "badge-inactive"}`}>
      {isActive ? "Active" : "Inactive"}
    </span>
  );
}

function SkillsCellRenderer({ value }) {
  if (!value) return null;
  const skills = Array.isArray(value)
    ? value
    : value.split(",").map((s) => s.trim());
  const visible = skills.slice(0, 2);
  const extra = skills.length - 2;
  return (
    <div className="skills-cell">
      {visible.map((skill, i) => (
        <span key={i} className="skill-pill">
          {skill}
        </span>
      ))}
      {extra > 0 && <span className="skill-more">+{extra}</span>}
    </div>
  );
}

function DateCellRenderer({ value }) {
  if (!value) return null;
  const date = new Date(value);
  if (isNaN(date)) return <span className="mono-value">{value}</span>;
  return (
    <span className="mono-value">
      {date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })}
    </span>
  );
}

// slightly muted department colors that work on dark bg
const deptColors = {
  Engineering: "#58A6FF",
  Marketing: "#BC8CFF",
  Sales: "#F0A84A",
  HR: "#0FA47F",
  Finance: "#3FB950",
};

function DeptCellRenderer({ value }) {
  const color = deptColors[value] || "#7D8590";
  return (
    <span
      className="dept-badge"
      style={{ backgroundColor: color + "22", color }}
    >
      {value}
    </span>
  );
}

function NameCellRenderer({ data }) {
  const fullName =
    data.firstName && data.lastName
      ? `${data.firstName} ${data.lastName}`
      : data.name || "—";
  const initials = fullName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const email = data.email || "";
  return (
    <div className="name-cell">
      <div className="name-avatar">{initials}</div>
      <div>
        <p className="name-full">{fullName}</p>
        {email && <p className="name-email">{email}</p>}
      </div>
    </div>
  );
}

// --- Main Component ---

function EmployeeGrid({ rowData }) {
  const gridRef = useRef();
  const [quickFilter, setQuickFilter] = useState("");

  const defaultColDef = useMemo(
    () => ({
      sortable: true,
      resizable: true,
      filter: true,
      minWidth: 100,
    }),
    [],
  );

  const isEmployeeData =
    rowData.length > 0 && "performanceRating" in rowData[0];

  const columnDefs = useMemo(() => {
    if (!rowData.length) return [];

    if (isEmployeeData) {
      return [
        {
          headerName: "#",
          field: "id",
          width: 60,
          pinned: "left",
          filter: false,
          cellStyle: { color: "#484F58", fontFamily: "IBM Plex Mono" },
        },
        {
          headerName: "Employee",
          field: "firstName",
          pinned: "left",
          width: 240,
          cellRenderer: NameCellRenderer,
          comparator: (a, b, nA, nB) =>
            `${nA.data.firstName} ${nA.data.lastName}`.localeCompare(
              `${nB.data.firstName} ${nB.data.lastName}`,
            ),
        },
        {
          headerName: "Department",
          field: "department",
          width: 145,
          cellRenderer: DeptCellRenderer,
          filter: "agTextColumnFilter",
        },
        {
          headerName: "Position",
          field: "position",
          width: 190,
          filter: "agTextColumnFilter",
        },
        {
          headerName: "Salary",
          field: "salary",
          width: 130,
          cellRenderer: SalaryCellRenderer,
          filter: "agNumberColumnFilter",
        },
        {
          headerName: "Performance",
          field: "performanceRating",
          width: 155,
          cellRenderer: RatingCellRenderer,
          filter: "agNumberColumnFilter",
        },
        {
          headerName: "Projects",
          field: "projectsCompleted",
          width: 110,
          cellStyle: { fontFamily: "IBM Plex Mono", textAlign: "center" },
          filter: "agNumberColumnFilter",
        },
        {
          headerName: "Hire Date",
          field: "hireDate",
          width: 145,
          cellRenderer: DateCellRenderer,
        },
        {
          headerName: "Location",
          field: "location",
          width: 130,
          filter: "agTextColumnFilter",
        },
        {
          headerName: "Age",
          field: "age",
          width: 80,
          cellStyle: { fontFamily: "IBM Plex Mono", textAlign: "center" },
          filter: "agNumberColumnFilter",
        },
        {
          headerName: "Skills",
          field: "skills",
          width: 200,
          cellRenderer: SkillsCellRenderer,
          sortable: false,
          filter: false,
          valueFormatter: (p) =>
            Array.isArray(p.value) ? p.value.join(", ") : p.value || "",
        },
        {
          headerName: "Manager",
          field: "manager",
          width: 160,
          valueFormatter: (p) => p.value || "—",
          filter: "agTextColumnFilter",
        },
        {
          headerName: "Status",
          field: "isActive",
          width: 110,
          cellRenderer: StatusCellRenderer,
          filter: false,
        },
      ];
    }

    // auto-columns for any other dataset
    return Object.keys(rowData[0]).map((key) => ({
      headerName:
        key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, " $1"),
      field: key,
      filter: true,
      width: 150,
    }));
  }, [rowData, isEmployeeData]);

  const onExport = useCallback(() => {
    gridRef.current.api.exportDataAsCsv({ fileName: "data-export.csv" });
  }, []);

  return (
    <div className="grid-section">
      <div className="grid-toolbar">
        <div className="search-wrapper">
          <svg
            width="15"
            height="15"
            fill="none"
            stroke="#484F58"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          <input
            className="search-input"
            placeholder="Search employees..."
            value={quickFilter}
            onChange={(e) => setQuickFilter(e.target.value)}
          />
        </div>
        <div className="toolbar-right">
          <span className="row-count">{rowData.length} records</span>
          <button className="export-btn" onClick={onExport}>
            ↓ Export CSV
          </button>
        </div>
      </div>

      {/* no wrapper class needed — theming API handles all grid styling */}
      <div style={{ height: 560, width: "100%" }}>
        <AgGridReact
          ref={gridRef}
          rowData={rowData}
          columnDefs={columnDefs}
          defaultColDef={defaultColDef}
          quickFilterText={quickFilter}
          animateRows={true}
          rowHeight={62}
          headerHeight={44}
          pagination={true}
          paginationPageSize={10}
          paginationPageSizeSelector={[10, 20, 50]}
          theme={darkGridTheme}
        />
      </div>
    </div>
  );
}

export default EmployeeGrid;
