import { Navigate, Outlet, useLocation } from "react-router-dom";
import { pagesByRole } from "../data/roleConfig.js";
import { useRole } from "./RoleContext.jsx";

export function RoleRoute({ page }) {
  const { role } = useRole();
  const location = useLocation();
  const allowed = (pagesByRole[role] ?? []).includes(page);

  if (!allowed) {
    return <Navigate to="/rooms-tables" replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}
