import { Navigate, Route, Routes } from "react-router-dom";
import "./App.css";
import { RoleProvider } from "./components/RoleContext.jsx";
import { RoleRoute } from "./components/RoleRoute.jsx";
import { AppLayout } from "./components/AppLayout.jsx";
import { StaffPage } from "./pages/StaffPage.jsx";
import { SimpleRolePage } from "./pages/SimpleRolePage.jsx";
import { RoomsTablesPage } from "./pages/RoomsTablesPage.jsx";

export default function App() {
  return (
    <RoleProvider>
      <Routes>
        <Route path="/" element={<Navigate to="/rooms-tables" replace />} />
        <Route element={<AppLayout />}>
          <Route element={<RoleRoute page="staff" />}>
            <Route path="/staff" element={<StaffPage />} />
          </Route>
          <Route element={<RoleRoute page="rooms" />}>
            <Route path="/rooms-tables" element={<RoomsTablesPage />} />
          </Route>
          <Route element={<RoleRoute page="orders" />}>
            <Route path="/orders" element={<SimpleRolePage page="orders" />} />
          </Route>
          <Route element={<RoleRoute page="reports" />}>
            <Route path="/reports" element={<SimpleRolePage page="reports" />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/rooms-tables" replace />} />
      </Routes>
    </RoleProvider>
  );
}
