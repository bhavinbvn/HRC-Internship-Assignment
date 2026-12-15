export const roles = ["Admin", "Manager", "Receptionist", "Waiter"];

// Example permissions for the demo. Confirm the real page map with the team.
export const pagesByRole = {
  Admin: ["staff", "rooms", "orders", "reports"],
  Manager: ["staff", "rooms", "orders", "reports"],
  Receptionist: ["rooms", "orders"],
  Waiter: ["rooms", "orders"],
};

export const pageInfo = {
  staff: { label: "Staff management", path: "/staff" },
  rooms: { label: "Rooms & tables", path: "/rooms-tables" },
  orders: { label: "Orders", path: "/orders" },
  reports: { label: "Reports", path: "/reports" },
};

