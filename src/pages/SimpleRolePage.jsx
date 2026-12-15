import { useRole } from "../components/RoleContext.jsx";

const pageText = {
  orders: {
    title: "Orders",
    description: "This is a sample orders view. Connect it to approved team data later.",
    items: ["Order #104 - Preparing", "Order #105 - Ready", "Order #106 - New"],
  },
  reports: {
    title: "Reports",
    description: "This is a sample reports view for the admin and manager demo roles.",
    items: ["Weekly sales report", "Staff activity summary"],
  },
};

export function SimpleRolePage({ page }) {
  const { role } = useRole();
  const info = pageText[page];

  return (
    <section className="page-stack">
      <div className="page-heading">
        <div><p className="section-label">{role.toUpperCase()} VIEW</p><h1>{info.title}</h1></div>
        <span className="sample-label">Sample data</span>
      </div>
      <article className="card">
        <p className="muted">{info.description}</p>
        <ul className="simple-list">
          {info.items.map((item) => <li key={item}>{item}</li>)}
        </ul>
      </article>
    </section>
  );
}
