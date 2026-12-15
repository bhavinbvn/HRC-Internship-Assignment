import { Navigate, Outlet, useLocation } from "react-router-dom";
import roleConfig from "../data/roleConfig.json";
import { useRole } from "./RoleContext.jsx";

export function RoleRoute({ page }) {
  const { role } = useRole();
  const location = useLocation();
  const allowed = (roleConfig.pagesByRole[role] ?? []).includes(page);

  if (!allowed) {
    return <Navigate to="/dashboard" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}
