import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import roleConfig from "../data/roleConfig.json";
import { useRole } from "./RoleContext.jsx";

export function AppLayout() {
  const { user, logOut } = useRole();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();
  const role = user?.role ?? "Waiter";
  const visiblePages = roleConfig.pagesByRole[role] ?? roleConfig.pagesByRole.Waiter;

  function handleLogOut() {
    logOut();
    navigate("/login", { replace: true });
  }

  const initials = (user?.name ?? "User")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  return (
    <div className="app-shell">
      <header className="mobile-header">
        <button
          className="menu-button"
          type="button"
          aria-expanded={menuOpen}
          aria-controls="main-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? "Close menu" : "Menu"}
        </button>
        <span className="brand mobile-brand">DineFlow</span>
      </header>

      <aside
        className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}
        id="main-navigation"
      >
        <NavLink className="brand" to="/dashboard">DineFlow</NavLink>
        <div className="role-summary"><span className="section-label">SIGNED IN AS</span><strong>{role}</strong></div>
        <p className="section-label">WORKSPACE</p>
        <nav className="side-nav" aria-label="Main navigation">
          {visiblePages.map((page) => (
            <NavLink
              key={page}
              to={roleConfig.pageInfo[page].path}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
            >
              {roleConfig.pageInfo[page].label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-note">Demo data only</div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div>
            <span className="section-label">RESTAURANT WORKSPACE</span>
            <p className="topbar-title">Admin and dashboard demo</p>
          </div>
          <div className="profile-panel" aria-label="Signed-in profile">
            <span className="profile-avatar">{initials}</span>
            <span className="profile-copy">
              <strong>{user?.name}</strong>
              <small>{user?.email}</small>
              <small className="profile-role">{role}</small>
            </span>
            <button className="button-secondary logout-button" type="button" onClick={handleLogOut}>Log out</button>
          </div>
        </header>
        <main className="page-container"><Outlet /></main>
      </div>
    </div>
  );
}
