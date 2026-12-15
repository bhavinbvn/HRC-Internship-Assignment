import { useMemo } from "react";
import { KpiCard } from "../components/KpiCard.jsx";
import dashboardData from "../data/dashboardData.json";
import roleConfig from "../data/roleConfig.json";
import sampleSales from "../data/salesData.json";
import { useRole } from "../components/RoleContext.jsx";

function localDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatRupees(amount) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function makeSampleSales() {
  return sampleSales.map((sale) => {
    const date = new Date();
    date.setDate(date.getDate() - sale.daysAgo);
    return { ...sale, date: localDateKey(date) };
  });
}

export function DashboardPage() {
  const { role } = useRole();
  const sales = makeSampleSales();
  const today = localDateKey(new Date());

  const todaySales = useMemo(
    () => sales
      .filter((sale) => sale.date === today)
      .reduce((total, sale) => total + Number(sale.amount || 0), 0),
    [sales, today],
  );

  const weeklySales = useMemo(() => {
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - index));
      const dateKey = localDateKey(date);
      const total = sales
        .filter((sale) => sale.date === dateKey)
        .reduce((sum, sale) => sum + Number(sale.amount || 0), 0);

      return {
        day: date.toLocaleDateString("en-IN", { weekday: "short" }),
        total,
      };
    });
  }, [sales]);

  const highestDailySales = Math.max(...weeklySales.map((day) => day.total), 1);
  const kpis = [
    {
      label: "Today's sales",
      value: formatRupees(todaySales),
      note: "Calculated from sales records",
    },
    ...dashboardData.kpis,
  ];

  return (
    <div className="page-stack">
      <section className="page-heading">
        <div>
          <p className="section-label">OVERVIEW</p>
          <h1>Dashboard</h1>
          <p className="muted">{roleConfig.roleDescriptions[role]}</p>
        </div>
      </section>

      <section className="kpi-grid" aria-label="Key performance indicators">
        {kpis.map((item) => <KpiCard key={item.label} {...item} />)}
      </section>

      <section className="card chart-card">
        <div className="card-heading">
          <div>
            <p className="section-label">REVENUE</p>
            <h2>{dashboardData.chartTitle}</h2>
          </div>
          <span className="muted">Last 7 days · ₹</span>
        </div>
        <div className="chart" aria-label="Weekly sample sales">
          {weeklySales.map((item) => {
            const height = item.total === 0 ? 0 : Math.max(8, (item.total / highestDailySales) * 100);
            return (
              <div className="bar-column" key={item.day}>
                <small className="bar-value">{formatRupees(item.total)}</small>
                <div className="bar-track">
                  <div
                    className="bar"
                    style={{ height: `${height}%` }}
                    title={`${item.day}: ${formatRupees(item.total)}`}
                  />
                </div>
                <span>{item.day}</span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
