import { useMemo, useState } from "react";
import roleConfig from "../data/roleConfig.json";
import { deleteLocalUser, getLocalStaff, getLocalUsers, saveLocalStaff, updateLocalUserProfile, updateLocalUserRole } from "../data/localStore.js";
import startingStaff from "../data/staffData.json";
import { useRole } from "../components/RoleContext.jsx";

const emptyForm = { name: "", role: "Waiter", status: "Active" };

export function StaffPage() {
  const { user, refreshProfile } = useRole();
  const [staff, setStaff] = useState(() => getLocalStaff(startingStaff));
  const [accounts, setAccounts] = useState(() => getLocalUsers());
  const [accountRoleDrafts, setAccountRoleDrafts] = useState(() =>
    Object.fromEntries(getLocalUsers().map((account) => [account.id, account.role === "Unassigned" ? "" : account.role])),
  );
  const [accountMessage, setAccountMessage] = useState("");
  const [editingAccount, setEditingAccount] = useState(null);
  const [accountEditForm, setAccountEditForm] = useState({ name: "", email: "", password: "" });
  const [accountEditError, setAccountEditError] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(null);
  const [accountDeleteError, setAccountDeleteError] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingStaff, setEditingStaff] = useState(null);
  const [deletingStaff, setDeletingStaff] = useState(null);
  const [editForm, setEditForm] = useState(emptyForm);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");

  const visibleStaff = useMemo(() => {
    const query = search.trim().toLowerCase();
    return staff.filter(
      (person) =>
        person.name.toLowerCase().includes(query) ||
        person.role.toLowerCase().includes(query),
    );
  }, [staff, search]);

  function storeStaff(nextStaff, successMessage) {
    setStaff(nextStaff);
    const saved = saveLocalStaff(nextStaff);
    setMessage(saved ? successMessage : "Could not save staff changes in this browser.");
  }

  function updateAddField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function addStaff(event) {
    event.preventDefault();
    const nextStaff = [...staff, { ...form, id: Date.now() }];
    storeStaff(nextStaff, "Staff member added and saved in this browser.");
    setForm(emptyForm);
  }

  function openEdit(person) {
    setEditingStaff(person);
    setEditForm({ name: person.name, role: person.role, status: person.status });
    setMessage("");
  }

  function updateEditField(event) {
    const { name, value } = event.target;
    setEditForm((current) => ({ ...current, [name]: value }));
  }

  function saveEdit(event) {
    event.preventDefault();
    const nextStaff = staff.map((person) =>
      person.id === editingStaff.id ? { ...person, ...editForm } : person,
    );
    storeStaff(nextStaff, "Staff details updated and saved in this browser.");
    setEditingStaff(null);
  }

  function deleteStaff(person) {
    setDeletingStaff(person);
  }

  function confirmDeleteStaff() {
    if (!deletingStaff) return;

    const nextStaff = staff.filter((item) => item.id !== deletingStaff.id);
    storeStaff(nextStaff, `${deletingStaff.name} was deleted from this browser.`);
    if (editingStaff?.id === deletingStaff.id) setEditingStaff(null);
    setDeletingStaff(null);
  }

  function changeAccountRole(account) {
    const nextRole = accountRoleDrafts[account.id] ?? account.role;
    if (!updateLocalUserRole(account.id, nextRole)) {
      setAccountMessage(account.role === "Admin" && nextRole !== "Admin" && accounts.filter((item) => item.role === "Admin").length === 1
        ? "The last Admin cannot be demoted. Assign another Admin first."
        : "Could not save this account role in this browser.");
      return;
    }

    const nextAccounts = getLocalUsers();
    setAccounts(nextAccounts);
    setAccountRoleDrafts(Object.fromEntries(nextAccounts.map((item) => [item.id, item.role === "Unassigned" ? "" : item.role])));
    if (account.id === user?.id) refreshProfile();
    setAccountMessage(`${account.name}'s role updated to ${nextRole}.`);
  }

  function openAccountEdit(account) {
    setEditingAccount(account);
    setAccountEditForm({ name: account.name, email: account.email, password: "" });
    setAccountEditError("");
  }

  async function saveAccountEdit(event) {
    event.preventDefault();
    let result;
    try {
      result = await updateLocalUserProfile(editingAccount.id, accountEditForm);
    } catch {
      setAccountEditError("Could not update this account in this browser.");
      return;
    }
    if (!result.ok) {
      const errors = {
        name: "Name must be 2 to 60 characters.",
        email: "Enter a valid email address.",
        password: "A new password must be 8 to 128 characters.",
        exists: "That email is already used by another account.",
        missing: "This account could not be found in this browser.",
        storage: "Could not save account changes in this browser.",
      };
      setAccountEditError(errors[result.reason] || "Could not update this account.");
      return;
    }

    const nextAccounts = getLocalUsers();
    setAccounts(nextAccounts);
    setAccountRoleDrafts(Object.fromEntries(nextAccounts.map((item) => [item.id, item.role === "Unassigned" ? "" : item.role])));
    if (editingAccount.id === user?.id) refreshProfile();
    setAccountMessage(`${result.profile.name}'s login account was updated.`);
    setEditingAccount(null);
  }

  function confirmDeleteAccount() {
    if (!deletingAccount || !deleteLocalUser(deletingAccount.id)) {
      setAccountDeleteError(deletingAccount?.role === "Admin" && accounts.filter((item) => item.role === "Admin").length === 1
        ? "The last Admin profile cannot be deleted. Assign another Admin first."
        : "Could not delete this login profile.");
      return;
    }

    const deletedCurrentUser = deletingAccount.id === user?.id;
    const nextAccounts = getLocalUsers();
    setAccounts(nextAccounts);
    setAccountRoleDrafts(Object.fromEntries(nextAccounts.map((item) => [item.id, item.role === "Unassigned" ? "" : item.role])));
    setAccountMessage(`${deletingAccount.name}'s login profile was deleted.`);
    setDeletingAccount(null);
    if (deletedCurrentUser) refreshProfile();
  }

  return (
    <div className="page-stack">
      <section className="page-heading">
        <div>
          <p className="section-label">TEAM</p>
          <h1>Staff management</h1>
          <p className="muted">Add, update, or remove sample staff records.</p>
        </div>
        <span className="sample-label">Demo only</span>
      </section>

      <section className="card">
        <h2>Add staff member</h2>
        <form className="staff-form" onSubmit={addStaff}>
          <label>
            Name
            <input
              name="name"
              value={form.name}
              onChange={updateAddField}
              required
              maxLength={60}
            />
          </label>
          <label>
            Role
            <select name="role" value={form.role} onChange={updateAddField}>
              {roleConfig.roles.map((role) => <option key={role}>{role}</option>)}
            </select>
          </label>
          <label>
            Status
            <select name="status" value={form.status} onChange={updateAddField}>
              <option>Active</option>
              <option>On leave</option>
            </select>
          </label>
          <div className="form-actions">
            <button className="button-primary" type="submit">Add staff</button>
          </div>
        </form>
        <p className="form-message" role="status">{message}</p>
      </section>

      <section className="card">
        <div className="card-heading">
          <div>
            <p className="section-label">REGISTERED USERS</p>
            <h2>Login accounts and roles</h2>
          </div>
        </div>
        <p className="muted">Change the demo role for an account registered in this browser.</p>
        <p className="form-message" role="status">{accountMessage}</p>
        <div className="staff-table-wrap">
          <table className="staff-table account-table">
            <thead><tr><th>Name</th><th>Email</th><th>Current role</th><th>New role</th><th>Role action</th><th>Account action</th></tr></thead>
            <tbody>
              {accounts.map((account) => {
                const draftRole = accountRoleDrafts[account.id] ?? (account.role === "Unassigned" ? "" : account.role);
                return (
                  <tr key={account.id}>
                    <td>{account.name}{account.id === user?.id ? " (you)" : ""}</td>
                    <td>{account.email}</td>
                    <td>{account.role === "Unassigned" ? "Role not assigned" : account.role}</td>
                    <td>
                      <select
                        className="account-role-select"
                        value={draftRole}
                        onChange={(event) => setAccountRoleDrafts((current) => ({ ...current, [account.id]: event.target.value }))}
                        aria-label={`New role for ${account.name}`}
                      >
                        <option value="">{account.role === "Unassigned" ? "Select role" : "Choose role"}</option>
                        {roleConfig.roles.map((role) => <option key={role}>{role}</option>)}
                      </select>
                    </td>
                    <td>
                      <button
                        className="text-button"
                        type="button"
                        disabled={!draftRole || draftRole === account.role}
                        onClick={() => changeAccountRole(account)}
                      >Save role</button>
                    </td>
                    <td className="staff-actions">
                      <button className="text-button" type="button" onClick={() => openAccountEdit(account)}>Edit</button>
                      <button className="text-button delete-button" type="button" onClick={() => { setDeletingAccount(account); setAccountDeleteError(""); }}>Delete</button>
                    </td>
                  </tr>
                );
              })}
              {accounts.length === 0 && <tr><td colSpan="6">No accounts registered in this browser yet.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="muted small-note">Role changes are saved in this browser. The account uses its new role after its next login or page refresh.</p>
      </section>

      <section className="card">
        <div className="card-heading">
          <h2>Staff list</h2>
          <label className="search-control">
            Search
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Name or role"
            />
          </label>
        </div>

        <div className="staff-table-wrap">
          <table className="staff-table">
            <thead>
              <tr><th>Name</th><th>Role</th><th>Status</th><th>Action</th></tr>
            </thead>
            <tbody>
              {visibleStaff.map((person) => (
                <tr key={person.id}>
                  <td>{person.name}</td>
                  <td>{person.role}</td>
                  <td>{person.status}</td>
                  <td className="staff-actions">
                    <button className="text-button" type="button" onClick={() => openEdit(person)}>
                      Edit
                    </button>
                    <button className="text-button delete-button" type="button" onClick={() => deleteStaff(person)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {visibleStaff.length === 0 && (
                <tr><td colSpan="4">No matching staff.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="muted small-note">
          Staff records are saved in this browser on this device.
        </p>
      </section>

      {editingStaff && (
        <div className="modal-backdrop" onMouseDown={() => setEditingStaff(null)}>
          <section
            className="edit-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-staff-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="modal-heading">
              <div>
                <p className="section-label">STAFF DETAILS</p>
                <h2 id="edit-staff-title">Edit staff member</h2>
              </div>
              <button
                className="modal-close"
                type="button"
                aria-label="Close edit dialog"
                onClick={() => setEditingStaff(null)}
              >
                ×
              </button>
            </div>

            <form className="modal-form" onSubmit={saveEdit}>
              <label>
                Name
                <input
                  name="name"
                  value={editForm.name}
                  onChange={updateEditField}
                  required
                  maxLength={60}
                  autoFocus
                />
              </label>
              <label>
                Role
                <select name="role" value={editForm.role} onChange={updateEditField}>
                  {roleConfig.roles.map((role) => <option key={role}>{role}</option>)}
                </select>
              </label>
              <label>
                Status
                <select name="status" value={editForm.status} onChange={updateEditField}>
                  <option>Active</option>
                  <option>On leave</option>
                </select>
              </label>
              <div className="modal-actions">
                <button className="button-secondary" type="button" onClick={() => setEditingStaff(null)}>
                  Cancel
                </button>
                <button className="button-primary" type="submit">Save changes</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {editingAccount && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditingAccount(null); }}>
          <section className="edit-modal" role="dialog" aria-modal="true" aria-labelledby="edit-account-title">
            <div className="modal-heading">
              <div><p className="section-label">LOGIN ACCOUNT</p><h2 id="edit-account-title">Edit account</h2></div>
              <button className="modal-close" type="button" aria-label="Close edit dialog" onClick={() => setEditingAccount(null)}>×</button>
            </div>
            <form className="modal-form" onSubmit={saveAccountEdit}>
              <label>Name
                <input name="name" value={accountEditForm.name} onChange={(event) => setAccountEditForm((current) => ({ ...current, name: event.target.value }))} maxLength={60} required autoFocus />
              </label>
              <label>Email
                <input name="email" type="email" value={accountEditForm.email} onChange={(event) => setAccountEditForm((current) => ({ ...current, email: event.target.value }))} maxLength={254} required />
              </label>
              <label>New password (optional)
                <input name="password" type="password" autoComplete="new-password" value={accountEditForm.password} onChange={(event) => setAccountEditForm((current) => ({ ...current, password: event.target.value }))} minLength={8} maxLength={128} placeholder="Leave blank to keep current password" />
              </label>
              <p className="form-message message-error" role="status">{accountEditError}</p>
              <div className="modal-actions">
                <button className="button-secondary" type="button" onClick={() => setEditingAccount(null)}>Cancel</button>
                <button className="button-primary" type="submit">Save account</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {deletingAccount && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setDeletingAccount(null); }}>
          <section className="edit-modal delete-modal" role="dialog" aria-modal="true" aria-labelledby="delete-account-title">
            <div className="modal-heading">
              <div><p className="section-label">LOGIN ACCOUNT</p><h2 id="delete-account-title">Delete login profile?</h2></div>
              <button className="modal-close" type="button" aria-label="Close delete dialog" onClick={() => setDeletingAccount(null)}>×</button>
            </div>
            <p className="muted">Delete the login profile for <strong>{deletingAccount.name}</strong> ({deletingAccount.email})? This removes the account from this browser.</p>
            <p className="form-message message-error" role="status">{accountDeleteError}</p>
            <div className="modal-actions">
              <button className="button-secondary" type="button" onClick={() => setDeletingAccount(null)}>Cancel</button>
              <button className="button-danger" type="button" onClick={confirmDeleteAccount}>Delete profile</button>
            </div>
          </section>
        </div>
      )}

      {deletingStaff && (
        <div className="modal-backdrop" onMouseDown={() => setDeletingStaff(null)}>
          <section
            className="edit-modal delete-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-staff-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="modal-heading">
              <div>
                <p className="section-label">CONFIRM ACTION</p>
                <h2 id="delete-staff-title">Delete staff member?</h2>
              </div>
              <button
                className="modal-close"
                type="button"
                aria-label="Close delete dialog"
                onClick={() => setDeletingStaff(null)}
              >
                ×
              </button>
            </div>
            <p className="muted">
              Remove <strong>{deletingStaff.name}</strong> from the staff list?
            </p>
            <div className="modal-actions">
              <button className="button-secondary" type="button" onClick={() => setDeletingStaff(null)}>
                Cancel
              </button>
              <button className="button-danger" type="button" onClick={confirmDeleteStaff}>
                Delete
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
