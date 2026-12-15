import { createContext, useContext, useMemo } from "react";

const RoleContext = createContext(null);

export function RoleProvider({ children }) {
  const user = { name: "Demo Operator", email: "demo@haven.local", role: "Receptionist" };
  const role = user.role;
  const value = useMemo(() => ({ user, role }), [user, role]);

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

export function useRole() {
  const context = useContext(RoleContext);
  if (!context) throw new Error("useRole must be used inside RoleProvider");
  return context;
}
