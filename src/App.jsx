// App.jsx
import { useState } from "react";
import StatsCard from "./components/StatsCard";
import EmployeeGrid from "./components/EmployeeGrid";
import DatasetModal from "./components/DatasetModal";
import WelcomeScreen from "./components/WelcomeScreen";

function App() {
  const [rowData, setRowData] = useState(null);
  const [datasetName, setDatasetName] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);

  const hasData = rowData && rowData.length > 0;

  const total = hasData ? rowData.length : 0;
  const active = hasData
    ? rowData.filter((e) => e.isActive === true || e.isActive === "true").length
    : 0;
  const avgSalary = hasData
    ? Math.round(
        rowData.reduce((s, e) => s + (Number(e.salary) || 0), 0) / total,
      )
    : 0;
  const avgRating = hasData
    ? (
        rowData.reduce((s, e) => s + (Number(e.performanceRating) || 0), 0) /
        total
      ).toFixed(2)
    : null;

  const formattedSalary = avgSalary
    ? new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0,
      }).format(avgSalary)
    : "N/A";

  function handleDatasetConfirm(data, name) {
    setRowData(data);
    setDatasetName(name);
    setModalOpen(false);
  }

  // show welcome screen until user picks a dataset
  if (!hasData) {
    return <WelcomeScreen onConfirm={handleDatasetConfirm} />;
  }

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <div className="header-brand">
            <div className="brand-dot" />
            <span className="brand-name">FactWise</span>
            <span className="brand-divider">/</span>
            <span className="brand-sub">Employee Dashboard</span>
          </div>
          <div className="header-right">
            <span className="header-date">
              {new Date().toLocaleDateString("en-US", {
                weekday: "short",
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </span>
            <button className="dataset-btn" onClick={() => setModalOpen(true)}>
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <ellipse cx="12" cy="5" rx="9" ry="3" />
                <path d="M3 5v14c0 1.66 4.03 3 9 3s9-1.34 9-3V5" />
                <path d="M3 12c0 1.66 4.03 3 9 3s9-1.34 9-3" />
              </svg>
              <span>{datasetName}</span>
              <span className="dataset-btn-count">{rowData.length}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="main">
        <div className="page-title-section">
          <h1 className="page-title">People Overview</h1>
          <p className="page-subtitle">
            Manage and explore your workforce data
          </p>
        </div>

        <div className="stats-row">
          <StatsCard
            label="Total Employees"
            value={total}
            sub="Across all departments"
            accent="#0FA47F"
          />
          <StatsCard
            label="Active Members"
            value={active}
            sub={`${total - active} currently inactive`}
            accent="#0FA47F"
          />
          <StatsCard
            label="Avg. Performance"
            value={avgRating || "—"}
            sub="Out of 5.0 rating"
            accent="#30363D"
          />
          <StatsCard
            label="Avg. Salary"
            value={formattedSalary}
            sub="Across all roles"
            accent="#30363D"
          />
        </div>

        <EmployeeGrid rowData={rowData} />
      </main>

      <DatasetModal
        isOpen={modalOpen}
        isWelcome={false}
        onClose={() => setModalOpen(false)}
        onConfirm={handleDatasetConfirm}
      />
    </div>
  );
}

export default App;
