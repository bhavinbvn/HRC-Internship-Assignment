import { useMemo, useState } from "react";
import { startingStaff } from "../data/staffData.js";
import { roles } from "../data/roleConfig.js";
import { getLocalStaff, saveLocalStaff } from "../data/localStore.js";

const emptyForm = { name: "", role: "Waiter", status: "Active" };

export function StaffPage() {
  const [staff, setStaff] = useState(() => getLocalStaff(startingStaff));
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");

  const visibleStaff = useMemo(() => {
    const query = search.trim().toLowerCase();
    return staff.filter((person) =>
      person.name.toLowerCase().includes(query) || person.role.toLowerCase().includes(query),
    );
  }, [staff, search]);

  function storeStaff(nextStaff, successMessage) {
    const saved = saveLocalStaff(nextStaff);
    setMessage(saved ? successMessage : "Could not save staff changes in this browser.");
    if (saved) setStaff(nextStaff);
    return saved;
  }

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function saveStaff(event) {
    event.preventDefault();
    const safeForm = { ...form, name: form.name.trim() };
    if (!safeForm.name || safeForm.name.length > 60 || !roles.includes(safeForm.role) || !["Active", "On leave"].includes(safeForm.status)) {
      setMessage("Enter a valid name, role, and status.");
      return;
    }
    let saved = false;
    if (editingId !== null) {
      const nextStaff = staff.map((person) =>
        person.id === editingId ? { ...person, ...safeForm } : person,
      );
      saved = storeStaff(nextStaff, "Staff details updated and saved in this browser.");
    } else {
      const nextStaff = [...staff, { ...safeForm, id: Date.now() }];
      saved = storeStaff(nextStaff, "Staff member added and saved in this browser.");
    }
    if (saved) {
      setForm(emptyForm);
      setEditingId(null);
    }
  }

  function startEdit(person) {
    setEditingId(person.id);
    setForm({ name: person.name, role: person.role, status: person.status });
    setMessage("");
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setMessage("");
  }

  return (
    <div className="page-stack">
      <section className="page-heading">
        <div>
          <p className="section-label">TEAM</p>
          <h1>Staff management</h1>
          <p className="muted">Add or update sample staff records.</p>
        </div>
        <span className="sample-label">Demo only</span>
      </section>

      <section className="card">
        <h2>{editingId !== null ? "Edit staff member" : "Add staff member"}</h2>
        <form className="staff-form" onSubmit={saveStaff}>
          <label>Name
            <input name="name" value={form.name} onChange={updateField} required maxLength={60} />
          </label>
          <label>Role
            <select name="role" value={form.role} onChange={updateField}>
              {roles.map((role) => <option key={role}>{role}</option>)}
            </select>
          </label>
          <label>Status
            <select name="status" value={form.status} onChange={updateField}>
              <option>Active</option>
              <option>On leave</option>
            </select>
          </label>
          <div className="form-actions">
            <button className="button-primary" type="submit">
              {editingId !== null ? "Save changes" : "Add staff"}
            </button>
            {editingId !== null && <button className="button-secondary" type="button" onClick={cancelEdit}>Cancel</button>}
          </div>
        </form>
        <p className="form-message" role="status">{message}</p>
      </section>

      <section className="card">
        <div className="card-heading">
          <h2>Staff list</h2>
          <label className="search-control">Search
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Name or role" />
          </label>
        </div>
        <div className="staff-table-wrap">
          <table className="staff-table">
            <thead><tr><th>Name</th><th>Role</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {visibleStaff.map((person) => (
                <tr key={person.id}>
                  <td>{person.name}</td><td>{person.role}</td><td>{person.status}</td>
                  <td><button className="text-button" type="button" onClick={() => startEdit(person)}>Edit</button></td>
                </tr>
              ))}
              {visibleStaff.length === 0 && <tr><td colSpan="4">No matching staff.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="muted small-note">Staff records are saved in this browser on this device. Clearing this site's browser data removes them.</p>
      </section>
    </div>
  );
}
