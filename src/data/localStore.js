const STAFF_KEY = "dineflow-demo-staff-v2";
const allowedRoles = ["Admin", "Manager", "Receptionist", "Waiter"];
const allowedStatuses = ["Active", "On leave"];

function readStaff() {
  try {
    const value = JSON.parse(localStorage.getItem(STAFF_KEY) ?? "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

export function getLocalStaff(fallback) {
  const seenIds = new Set();
  const stored = readStaff().filter((person) => {
    if (!person || typeof person !== "object" || Array.isArray(person)) return false;
    const validId = (typeof person.id === "string" && person.id.length <= 80) || (Number.isSafeInteger(person.id) && person.id >= 0);
    const validName = typeof person.name === "string" && person.name.trim().length > 0 && person.name.length <= 60;
    const idKey = String(person.id);
    if (!validId || !validName || !allowedRoles.includes(person.role) || !allowedStatuses.includes(person.status) || seenIds.has(idKey)) return false;
    seenIds.add(idKey);
    return true;
  });
  return stored.length ? stored : fallback;
}

export function saveLocalStaff(staff) {
  if (!Array.isArray(staff) || staff.some((person) => !person || typeof person.id === "undefined" || typeof person.name !== "string" || !person.name.trim() || person.name.length > 60 || !allowedRoles.includes(person.role) || !allowedStatuses.includes(person.status))) return false;
  try {
    localStorage.setItem(STAFF_KEY, JSON.stringify(staff));
    return true;
  } catch {
    return false;
  }
}
