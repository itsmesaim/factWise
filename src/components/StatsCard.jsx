// StatsCard.jsx
// just a simple card to show the summary numbers at the top

function StatsCard({ label, value, sub, accent }) {
  return (
    <div
      className="stats-card"
      style={{ borderTop: `3px solid ${accent || "#0FA47F"}` }}
    >
      <p className="stats-label">{label}</p>
      <h2 className="stats-value">{value}</h2>
      {sub && <p className="stats-sub">{sub}</p>}
    </div>
  );
}

export default StatsCard;
