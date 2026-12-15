import roleConfig from "./roleConfig.json";

const { roles } = roleConfig;
const registrationRoles = ["Receptionist", "Waiter"];

const USERS_KEY = "dineflow-demo-users-v2";
const STAFF_KEY = "dineflow-demo-staff-v2";
const STAFF_SEED_MIGRATION_KEY = "dineflow-demo-staff-seed-v1";
const SESSION_KEY = "dineflow-demo-session-v2";
const ROLE_MIGRATION_KEY = "dineflow-demo-role-cleanup-v2";
const HASH_ROUNDS = 600000;

function readArray(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function writeArray(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function migrateLegacyRoleData() {
  try {
    if (localStorage.getItem(ROLE_MIGRATION_KEY) === "done") return;
    const users = readArray(USERS_KEY);
    const migratedUsers = users.map((user) => {
      if (!user || typeof user !== "object") return user;
      const cleanUser = { ...user };
      delete cleanUser.requestedRole;
      return cleanUser.role === "Waiter" ? { ...cleanUser, role: "Unassigned" } : cleanUser;
    });
    if (writeArray(USERS_KEY, migratedUsers)) {
      localStorage.setItem(ROLE_MIGRATION_KEY, "done");
    }
  } catch {
    // Storage may be unavailable; normal account reads can still continue.
  }
}

function bytesToBase64(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function base64ToBytes(value) {
  return Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
}

async function hashPassword(password, salt, iterations) {
  if (!globalThis.crypto?.subtle) {
    throw new Error("Password hashing is unavailable in this browser context.");
  }

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations },
    key,
    256,
  );
  return new Uint8Array(bits);
}

function profileOnly(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export function getLocalUsers() {
  migrateLegacyRoleData();
  return readArray(USERS_KEY)
    .filter((user) => user
      && typeof user.id === "string"
      && typeof user.name === "string"
      && typeof user.email === "string"
      && (roles.includes(user.role) || user.role === "Unassigned"))
    .map(profileOnly);
}

export function updateLocalUserRole(userId, role) {
  if (typeof userId !== "string" || !roles.includes(role)) return false;
  const users = readArray(USERS_KEY);
  const existing = users.find((user) => user?.id === userId);
  if (!existing) return false;
  if (existing.role === "Admin" && role !== "Admin"
    && !users.some((user) => user?.id !== userId && user?.role === "Admin")) return false;
  return writeArray(USERS_KEY, users.map((user) =>
    user?.id === userId ? { ...user, role } : user,
  ));
}

export async function updateLocalUserProfile(userId, { name, email, password }) {
  const normalizedName = name.trim().replace(/\s+/g, " ");
  const normalizedEmail = email.trim().toLowerCase();
  if (normalizedName.length < 2 || normalizedName.length > 60) {
    return { ok: false, reason: "name" };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return { ok: false, reason: "email" };
  }
  if (password && (password.length < 8 || password.length > 128)) {
    return { ok: false, reason: "password" };
  }

  const users = readArray(USERS_KEY);
  const existing = users.find((item) => item?.id === userId);
  if (!existing) return { ok: false, reason: "missing" };
  if (users.some((item) => item?.id !== userId && item?.email === normalizedEmail)) {
    return { ok: false, reason: "exists" };
  }

  let updated = { ...existing, name: normalizedName, email: normalizedEmail };
  if (password) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const passwordHash = await hashPassword(password, salt, HASH_ROUNDS);
    updated = {
      ...updated,
      salt: bytesToBase64(salt),
      passwordHash: bytesToBase64(passwordHash),
      iterations: HASH_ROUNDS,
    };
  }

  const saved = writeArray(USERS_KEY, users.map((item) => item?.id === userId ? updated : item));
  if (!saved) return { ok: false, reason: "storage" };

  try {
    const session = JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? "null");
    if (session?.email === existing.email) setLocalSession(normalizedEmail);
  } catch {
    // Profile updates should still succeed if session data is unavailable.
  }
  return { ok: true, profile: profileOnly(updated) };
}

export function deleteLocalUser(userId) {
  const users = readArray(USERS_KEY);
  const existing = users.find((item) => item?.id === userId);
  if (!existing) return false;
  if (existing.role === "Admin"
    && !users.some((item) => item?.id !== userId && item?.role === "Admin")) return false;
  const saved = writeArray(USERS_KEY, users.filter((item) => item?.id !== userId));
  if (!saved) return false;

  try {
    const session = JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? "null");
    if (session?.email === existing.email) clearLocalSession();
  } catch {
    clearLocalSession();
  }
  return true;
}

export async function registerLocalUser({ name, email, password, role: selectedRole }) {
  const normalizedName = name.trim().replace(/\s+/g, " ");
  const normalizedEmail = email.trim().toLowerCase();
  if (normalizedName.length < 2 || normalizedName.length > 60) {
    return { ok: false, reason: "name" };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return { ok: false, reason: "email" };
  }
  if (password.length < 8 || password.length > 128) {
    return { ok: false, reason: "password" };
  }
  migrateLegacyRoleData();
  const users = readArray(USERS_KEY);
  if (users.some((user) => user.email === normalizedEmail)) {
    return { ok: false, reason: "exists" };
  }

  const hasAdmin = users.some((user) => user?.role === "Admin");
  if (hasAdmin && !registrationRoles.includes(selectedRole)) {
    return { ok: false, reason: "role" };
  }
  // Bootstrap one Admin for this frontend-only demo. Public registration can
  // only create standard staff roles; Admin and Manager assign elevated roles.
  const role = hasAdmin ? selectedRole : "Admin";

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const passwordHash = await hashPassword(password, salt, HASH_ROUNDS);
  const id = globalThis.crypto.randomUUID?.() ?? String(Date.now());
  const newUser = {
    id,
    name: normalizedName,
    email: normalizedEmail,
    role,
    salt: bytesToBase64(salt),
    passwordHash: bytesToBase64(passwordHash),
    iterations: HASH_ROUNDS,
  };

  if (!writeArray(USERS_KEY, [...users, newUser])) {
    return { ok: false, reason: "storage" };
  }
  return { ok: true, profile: profileOnly(newUser) };
}

export async function checkLocalLogin(email, password) {
  migrateLegacyRoleData();
  const normalizedEmail = email.trim().toLowerCase();
  const user = readArray(USERS_KEY).find((item) =>
    item && typeof item.email === "string" && item.email === normalizedEmail,
  );
  if (!user) return null;
  const isWaitingForRole = user.role === "Unassigned";
  if ((!roles.includes(user.role) && !isWaitingForRole)
    || typeof user.salt !== "string"
    || typeof user.passwordHash !== "string"
    || !Number.isInteger(user.iterations)
    || user.iterations < 100000
    || user.iterations > 2000000) return null;

  try {
    const actualHash = await hashPassword(
      password,
      base64ToBytes(user.salt),
      user.iterations,
    );
    if (bytesToBase64(actualHash) !== user.passwordHash) return null;

    if (isWaitingForRole) return { pendingRole: true };

    if (user.iterations < HASH_ROUNDS) {
      const upgradedSalt = crypto.getRandomValues(new Uint8Array(16));
      const upgradedHash = await hashPassword(password, upgradedSalt, HASH_ROUNDS);
      const upgradedUser = {
        ...user,
        salt: bytesToBase64(upgradedSalt),
        passwordHash: bytesToBase64(upgradedHash),
        iterations: HASH_ROUNDS,
      };
      const users = readArray(USERS_KEY).map((item) => item?.id === user.id ? upgradedUser : item);
      writeArray(USERS_KEY, users);
    }

    return profileOnly(user);
  } catch {
    return null;
  }
}

export function getLocalProfile() {
  migrateLegacyRoleData();
  try {
    const session = JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? "null");
    if (!session?.email) return null;
    const user = readArray(USERS_KEY).find((item) => item.email === session.email);
    return user && roles.includes(user.role) ? profileOnly(user) : null;
  } catch {
    return null;
  }
}

export function setLocalSession(email) {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ email }));
  } catch {
    // The app can still show the current session until the page is reloaded.
  }
}

export function clearLocalSession() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // No action is needed if session storage is unavailable.
  }
}

export function getLocalStaff(fallback) {
  try {
    const raw = localStorage.getItem(STAFF_KEY);
    if (raw === null) return fallback;
    const stored = JSON.parse(raw);
    if (!Array.isArray(stored)) return fallback;

    // Add new sample staff once without changing stored login profiles.
    if (localStorage.getItem(STAFF_SEED_MIGRATION_KEY) !== "done") {
      const knownIds = new Set(stored.map((person) => person?.id));
      const additions = fallback.filter((person) => person.id >= 4 && !knownIds.has(person.id));
      const merged = [...stored, ...additions];
      if (writeArray(STAFF_KEY, merged)) {
        localStorage.setItem(STAFF_SEED_MIGRATION_KEY, "done");
        return merged;
      }
    }

    return stored;
  } catch {
    return fallback;
  }
}

export function saveLocalStaff(staff) {
  return writeArray(STAFF_KEY, staff);
}

