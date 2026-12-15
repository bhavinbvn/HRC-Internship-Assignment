import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { pagesByRole, pageInfo } from "../data/roleConfig.js";
import { useRole } from "./RoleContext.jsx";

export function AppLayout() {
  const { user } = useRole();
  const [menuOpen, setMenuOpen] = useState(false);
  const role = user?.role ?? "Waiter";
  const visiblePages = pagesByRole[role] ?? pagesByRole.Waiter;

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
        <NavLink className="brand" to="/rooms-tables">DineFlow</NavLink>
        <div className="role-summary"><span className="section-label">DEMO ROLE</span><strong>{role}</strong></div>
        <p className="section-label">WORKSPACE</p>
        <nav className="side-nav" aria-label="Main navigation">
          {visiblePages.map((page) => (
            <NavLink
              key={page}
              to={pageInfo[page].path}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
            >
              {pageInfo[page].label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-note">Demo data only</div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div>
            <span className="section-label">RESTAURANT WORKSPACE</span>
            <p className="topbar-title">Rooms and restaurant tables</p>
          </div>
          <div className="profile-panel" aria-label="Signed-in profile">
            <span className="profile-avatar">{initials}</span>
            <span className="profile-copy">
              <strong>{user?.name}</strong>
              <small>{user?.email}</small>
              <small className="profile-role">{role}</small>
            </span>
          </div>
        </header>
        <main className="page-container"><Outlet /></main>
      </div>
    </div>
  );
}
