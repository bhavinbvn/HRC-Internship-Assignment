export const roles = ["Admin", "Manager", "Receptionist", "Waiter"];

// Example permissions for the demo. Confirm the real page map with the team.
export const pagesByRole = {
  Admin: ["dashboard", "staff", "orders", "reports"],
  Manager: ["dashboard", "staff", "orders", "reports"],
  Receptionist: ["dashboard", "orders"],
  Waiter: ["dashboard", "orders"],
};

export const pageInfo = {
  dashboard: { label: "Dashboard", path: "/dashboard" },
  staff: { label: "Staff management", path: "/staff" },
  orders: { label: "Orders", path: "/orders" },
  reports: { label: "Reports", path: "/reports" },
};

export const roleDescriptions = {
  Admin: "Manage the workspace, staff, and reports.",
  Manager: "Review staff activity and restaurant operations.",
  Receptionist: "Review the dashboard and order queue.",
  Waiter: "Review the dashboard and assigned orders.",
};
