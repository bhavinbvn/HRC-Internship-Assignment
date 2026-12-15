import { createContext, useContext, useMemo, useState } from "react";
import { clearLocalSession, getLocalProfile, setLocalSession } from "../data/localStore.js";

const RoleContext = createContext(null);

export function RoleProvider({ children }) {
  const [user, setUser] = useState(getLocalProfile);
  const role = user?.role ?? null;

  function logIn(profile) {
    setLocalSession(profile.email);
    setUser(profile);
  }

  function logOut() {
    clearLocalSession();
    setUser(null);
  }

  function refreshProfile() {
    setUser(getLocalProfile());
  }

  const value = useMemo(() => ({ user, role, logIn, logOut, refreshProfile }), [user, role]);

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

export function useRole() {
  const context = useContext(RoleContext);
  if (!context) throw new Error("useRole must be used inside RoleProvider");
  return context;
}
