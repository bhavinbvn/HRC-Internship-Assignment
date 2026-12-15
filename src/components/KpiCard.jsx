export function KpiCard({ label, value, note }) {
  return (
    <article className="card kpi-card">
      <p className="muted">{label}</p>
      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  );
}
