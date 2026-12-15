import { useMemo, useState } from "react";
import sampleRooms from "../modules/rooms-tables/rooms.json";
import sampleTables from "../modules/rooms-tables/tables.json";
const today = new Date().toISOString().slice(0, 10);
// Demo room prices are stored in INR; this formatter adds the rupee symbol and Indian digit grouping.
const inrFormat = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const roomStatuses = ["Available", "Booked", "Reserved", "Occupied", "Cleaning", "Maintenance"];
const roomCategories = ["Standard", "Deluxe", "Suite"];
const bookingStatuses = ["Confirmed", "Checked in", "Checked out"];
const tableStatuses = ["Available", "Reserved", "Occupied"];
const reservationStatuses = ["Confirmed", "Cancelled"];
const isDate = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
// Build the floor plan from the areas that currently have at least one table.
const getTableAreas = (tables) => [...new Set(tables.map((table) => table.area.trim()).filter(Boolean))];

// Treat browser storage as user-editable input: ignore invalid JSON or records with an unexpected shape.
const readLocal = (key, fallback, isValidRecord = () => true) => {
  try {
    const stored = JSON.parse(localStorage.getItem(`hrc.roomsTables.${key}`) ?? "null");
    if (!Array.isArray(stored)) return fallback;
    return stored.filter((record) => record && typeof record === "object" && !Array.isArray(record) && isValidRecord(record));
  }
  catch { return fallback; }
};

// Catch storage quota and browser privacy-mode errors instead of breaking the page.
const saveLocal = (key, value) => {
  try { localStorage.setItem(`hrc.roomsTables.${key}`, JSON.stringify(value)); return true; }
  catch { return false; }
};
const readDeletedIds = (key) => {
  try {
    const stored = JSON.parse(localStorage.getItem(`hrc.roomsTables.${key}`) ?? "[]");
    return Array.isArray(stored) ? stored.filter((id) => typeof id === "string") : [];
  } catch { return []; }
};

// Keep newly added sample rooms while preserving any room statuses already saved by the user.
const loadRooms = () => {
  const saved = readLocal("rooms", [], (room) => typeof room.id === "string" && /^R-\d+$/.test(room.id) && typeof room.name === "string" && room.name.trim().length > 0 && room.name.length <= 60 && roomCategories.includes(room.category) && Number.isInteger(room.price) && room.price >= 0 && room.price <= 1000000 && Number.isInteger(room.guests) && room.guests >= 1 && room.guests <= 6 && roomStatuses.includes(room.status));
  const deletedIds = readDeletedIds("deletedRooms");
  const savedById = new Map(saved.map((room) => [room.id, room]));
  const seedIds = new Set(sampleRooms.map((room) => room.id));
  const seededRooms = sampleRooms.filter((room) => !deletedIds.includes(room.id)).map((room) => {
    const savedRoom = savedById.get(room.id);
    return { ...room, status: savedRoom?.status ?? room.status, price: savedRoom?.price >= 1000 ? savedRoom.price : room.price };
  });
  const addedRooms = saved.filter((room) => !seedIds.has(room.id) && !deletedIds.includes(room.id));
  return [...seededRooms, ...addedRooms];
};
// Merge the larger sample floor plan with statuses retained from an earlier visit.
const loadTables = () => {
  const saved = readLocal("tables", [], (table) => typeof table.id === "string" && /^T-\d+$/.test(table.id) && typeof table.area === "string" && table.area.trim().length > 0 && table.area.length <= 40 && [2, 4, 6].includes(table.seats) && tableStatuses.includes(table.status));
  const deletedIds = readDeletedIds("deletedTables");
  const savedById = new Map(saved.map((table) => [table.id, table]));
  const seedIds = new Set(sampleTables.map((table) => table.id));
  const seededTables = sampleTables.filter((table) => !deletedIds.includes(table.id)).map((table) => ({ ...table, ...savedById.get(table.id) }));
  const addedTables = saved.filter((table) => !seedIds.has(table.id) && !deletedIds.includes(table.id));
  return [...seededTables, ...addedTables];
};
const roomTabs = ["Rooms", "Availability", "Bookings", "Manage rooms", "Room maintenance", "Check-in / out"];
const tableTabs = ["Table layout", "Reservations", "Manage tables"];

export function RoomsTablesPage() {
  const [tab, setTab] = useState("Rooms");
  const [rooms, setRooms] = useState(loadRooms);
  const [bookings, setBookings] = useState(() => readLocal("bookings", [], (booking) => typeof booking.id === "string" && /^BK-\d+$/.test(booking.id) && typeof booking.guest === "string" && booking.guest.trim().length > 0 && booking.guest.length <= 60 && typeof booking.room === "string" && /^R-\d+$/.test(booking.room) && roomCategories.includes(booking.category) && bookingStatuses.includes(booking.status) && isDate(booking.checkIn) && isDate(booking.checkOut) && booking.checkOut > booking.checkIn));
  const [tables, setTables] = useState(loadTables);
  const [reservations, setReservations] = useState(() => readLocal("reservations", [], (reservation) => typeof reservation.id === "string" && /^TR-\d+$/.test(reservation.id) && typeof reservation.guest === "string" && reservation.guest.trim().length > 0 && reservation.guest.length <= 60 && typeof reservation.table === "string" && /^T-\d+$/.test(reservation.table) && reservationStatuses.includes(reservation.status) && isDate(reservation.date) && typeof reservation.time === "string" && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(reservation.time) && Number.isInteger(reservation.guests) && reservation.guests >= 1 && reservation.guests <= 6));
  const [category, setCategory] = useState("All categories");
  const [message, setMessage] = useState("");
  const [roomForm, setRoomForm] = useState({ guest: "", room: "", checkIn: today, checkOut: "" });
  const [tableForm, setTableForm] = useState({ guest: "", date: today, time: "19:00", guests: "2", table: "" });

  const activeGroup = tableTabs.includes(tab) ? "Tables" : "Rooms";
  const availableRooms = rooms.filter((room) => room.status === "Available");
  const visibleRooms = useMemo(() => rooms.filter((room) => category === "All categories" || room.category === category), [rooms, category]);
  const occupiedCount = rooms.filter((room) => room.status === "Occupied").length;
  const saveRooms = (next) => { setRooms(next); saveLocal("rooms", next); };
  const saveBookings = (next) => { setBookings(next); saveLocal("bookings", next); };
  const saveTables = (next) => { setTables(next); saveLocal("tables", next); };
  const showMessage = (text) => setMessage(text);

  function addRoom(details) {
    const name = details.name.trim();
    const guests = Number(details.guests);
    const price = Number(details.price);
    if (!name || name.length > 60 || !roomCategories.includes(details.category)) { showMessage("Enter a room name and choose a valid category."); return false; }
    if (!Number.isInteger(price) || price < 1000 || price > 1000000) { showMessage("Enter a room rate between ₹1,000 and ₹10,00,000 per night."); return false; }
    if (!Number.isInteger(guests) || guests < 1 || guests > 6) { showMessage("Guest capacity must be between 1 and 6."); return false; }
    const lastId = Math.max(0, ...sampleRooms.concat(rooms).map((room) => Number(room.id.split("-")[1]) || 0), ...readDeletedIds("deletedRooms").map((id) => Number(id.split("-")[1]) || 0));
    const next = [{ id: `R-${lastId + 1}`, name, category: details.category, guests, price, status: "Available" }, ...rooms];
    saveRooms(next);
    showMessage(`${name} added to the room list.`);
    return true;
  }

  function updateRoomDetails(roomId, details) {
    const name = details.name.trim();
    const price = Number(details.price);
    if (!name || name.length > 60) { showMessage("Enter a room name up to 60 characters."); return false; }
    if (!Number.isInteger(price) || price < 1000 || price > 1000000) { showMessage("Enter a nightly rate between ₹1,000 and ₹10,00,000."); return false; }
    saveRooms(rooms.map((room) => room.id === roomId ? { ...room, name, price } : room));
    showMessage(`${roomId} room details updated.`);
    return true;
  }

  function deleteRoom(room) {
    if (bookings.some((booking) => booking.room === room.id && booking.status !== "Checked out")) return showMessage("This room has an active booking and cannot be deleted.");
    if (!window.confirm(`Delete ${room.id} — ${room.name}?`)) return;
    saveRooms(rooms.filter((item) => item.id !== room.id));
    // Keep deleted IDs reserved so a later addition cannot reuse a historical room ID.
    saveLocal("deletedRooms", [...new Set([...readDeletedIds("deletedRooms"), room.id])]);
    showMessage(`${room.id} deleted.`);
  }

  function addTable(details) {
    const area = details.area.trim();
    const seats = Number(details.seats);
    if (!area || area.length > 40 || ![2, 4, 6].includes(seats)) { showMessage("Enter a dining area (up to 40 characters) and choose table capacity."); return false; }
    const lastId = Math.max(0, ...sampleTables.concat(tables).map((table) => Number(table.id.split("-")[1]) || 0), ...readDeletedIds("deletedTables").map((id) => Number(id.split("-")[1]) || 0));
    const next = [{ id: `T-${String(lastId + 1).padStart(2, "0")}`, area, seats, status: "Available" }, ...tables];
    saveTables(next);
    showMessage(`${next[0].id} added to the table layout.`);
    return true;
  }

  function deleteTable(table) {
    if (reservations.some((reservation) => reservation.table === table.id && reservation.status === "Confirmed")) return showMessage("This table has a confirmed reservation. Cancel the reservation before deleting it.");
    if (!window.confirm(`Delete ${table.id} from ${table.area}? Its status is ${table.status}.`)) return;
    saveTables(tables.filter((item) => item.id !== table.id));
    // Keep deleted IDs reserved so reservation history never points to a reused table ID.
    saveLocal("deletedTables", [...new Set([...readDeletedIds("deletedTables"), table.id])]);
    showMessage(`${table.id} deleted.`);
  }

  function createBooking(event) {
    event.preventDefault();
    const guest = roomForm.guest.trim();
    if (!guest || guest.length > 60) return showMessage("Enter a guest name up to 60 characters.");
    const room = rooms.find((item) => item.id === roomForm.room);
    if (!room || room.status !== "Available") return showMessage("Choose an available room.");
    if (!isDate(roomForm.checkIn) || !isDate(roomForm.checkOut) || roomForm.checkIn < today || roomForm.checkOut <= roomForm.checkIn) return showMessage("Choose valid dates; check-out must be after check-in.");
    // A room cannot have two active stays whose date ranges overlap.
    const conflict = bookings.some((booking) => booking.room === room.id && booking.status !== "Checked out" && roomForm.checkIn < booking.checkOut && roomForm.checkOut > booking.checkIn);
    if (conflict) return showMessage("These dates overlap an existing reservation.");
    const next = [{ id: `BK-${Date.now().toString().slice(-5)}`, guest, room: room.id, category: room.category, checkIn: roomForm.checkIn, checkOut: roomForm.checkOut, status: "Confirmed" }, ...bookings];
    saveBookings(next);
    // A confirmed room stay marks that room as booked until check-in.
    saveRooms(rooms.map((item) => item.id === room.id ? { ...item, status: "Booked" } : item));
    setRoomForm({ guest: "", room: "", checkIn: today, checkOut: "" });
    showMessage(saveLocal("bookings", next) ? "Booking saved in this browser." : "Could not save. Check browser storage settings.");
  }

  function updateBooking(booking, status) {
    const next = bookings.map((item) => item.id === booking.id ? { ...item, status } : item);
    saveBookings(next);
    // Keep room housekeeping status in sync with guest arrival and departure.
    if (status === "Checked in" || status === "Checked out") {
      saveRooms(rooms.map((room) => room.id === booking.room ? { ...room, status: status === "Checked in" ? "Occupied" : "Cleaning" } : room));
    }
    showMessage(`${booking.guest} marked ${status.toLowerCase()}.`);
  }

  function createReservation(event) {
    event.preventDefault();
    const guest = tableForm.guest.trim();
    const partySize = Number(tableForm.guests);
    if (!guest || guest.length > 60) return showMessage("Enter a guest name up to 60 characters.");
    if (!Number.isInteger(partySize) || partySize < 1 || partySize > 6) return showMessage("Party size must be between 1 and 6 guests.");
    if (!isDate(tableForm.date) || tableForm.date < today || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(tableForm.time)) return showMessage("Choose a valid future date and time.");
    const table = tables.find((item) => item.id === tableForm.table);
    if (!table || table.status !== "Available") return showMessage("Choose an available table.");
    // Reject a party larger than the selected table's seating capacity.
    if (partySize > table.seats) return showMessage(`That table seats up to ${table.seats} guests.`);
    const next = [{ id: `TR-${Date.now().toString().slice(-5)}`, ...tableForm, guest, guests: partySize, status: "Confirmed" }, ...reservations];
    setReservations(next); saveLocal("reservations", next);
    saveTables(tables.map((item) => item.id === table.id ? { ...item, status: "Reserved" } : item));
    setTableForm({ guest: "", date: today, time: "19:00", guests: "2", table: "" });
    showMessage("Table reservation saved in this browser.");
  }

  function cancelReservation(reservation) {
    const next = reservations.map((item) => item.id === reservation.id ? { ...item, status: "Cancelled" } : item);
    setReservations(next); saveLocal("reservations", next);
    saveTables(tables.map((table) => table.id === reservation.table ? { ...table, status: "Available" } : table));
    showMessage("Reservation cancelled.");
  }

  return (
    <div className="page-stack">
      <section className="page-heading">
        <div><p className="section-label">HOTEL & RESTAURANT</p><h1>{activeGroup === "Rooms" ? "Rooms" : "Restaurant tables"}</h1><p className="muted">{activeGroup === "Rooms" ? "Manage room listings, availability, bookings and housekeeping." : "Manage dining areas, table layout and reservations."}</p></div>
        <span className="sample-label">Demo data · saved in this browser</span>
      </section>
      <div className="rooms-group-tabs" role="tablist" aria-label="Choose Rooms or Tables">
        <button role="tab" aria-selected={activeGroup === "Rooms"} className={activeGroup === "Rooms" ? "rooms-group-tab active" : "rooms-group-tab"} onClick={() => { setTab("Rooms"); setMessage(""); }}><span className="group-tab-icon">⌂</span><span>Rooms<small>{rooms.length} rooms · stays</small></span></button>
        <button role="tab" aria-selected={activeGroup === "Tables"} className={activeGroup === "Tables" ? "rooms-group-tab active" : "rooms-group-tab"} onClick={() => { setTab("Table layout"); setMessage(""); }}><span className="group-tab-icon">▦</span><span>Restaurant tables<small>{tables.length} tables · dining</small></span></button>
      </div>
      {activeGroup === "Rooms" ? <section className="rooms-kpis" aria-label="Room summary">
        <article className="card kpi-card"><p className="muted">Rooms in service</p><strong>{rooms.length}</strong><small>Across Standard, Deluxe and Suite</small></article>
        <article className="card kpi-card"><p className="muted">Occupied rooms</p><strong>{occupiedCount}</strong><small>{rooms.length ? Math.round(occupiedCount / rooms.length * 100) : 0}% current occupancy</small></article>
        <article className="card kpi-card"><p className="muted">Ready to book</p><strong>{availableRooms.length}</strong><small>Available right now</small></article>
        <article className="card kpi-card"><p className="muted">Needs attention</p><strong>{rooms.filter((room) => ["Cleaning", "Maintenance"].includes(room.status)).length}</strong><small>Cleaning or maintenance</small></article>
      </section> : <section className="rooms-kpis" aria-label="Restaurant table summary">
        <article className="card kpi-card"><p className="muted">Tables in service</p><strong>{tables.length}</strong><small>Across three dining areas</small></article>
        <article className="card kpi-card"><p className="muted">Available tables</p><strong>{tables.filter((table) => table.status === "Available").length}</strong><small>Ready for seating</small></article>
        <article className="card kpi-card"><p className="muted">Occupied tables</p><strong>{tables.filter((table) => table.status === "Occupied").length}</strong><small>Guests seated now</small></article>
        <article className="card kpi-card"><p className="muted">Reservations</p><strong>{reservations.filter((item) => item.status === "Confirmed").length}</strong><small>Confirmed dining visits</small></article>
      </section>}
      <section className="card rooms-workspace">
        {/* Keep room tasks and dining tasks in separate tab rows. */}
        <div className="rooms-tabs" role="tablist" aria-label={`${activeGroup} pages`}>{(activeGroup === "Rooms" ? roomTabs : tableTabs).map((item) => <button key={item} role="tab" aria-selected={tab === item} className={tab === item ? "rooms-tab active" : "rooms-tab"} onClick={() => { setTab(item); setMessage(""); }}>{item}</button>)}</div>
        {message && <p className="form-message" role="status">{message}</p>}
        {tab === "Rooms" && <RoomsSection rooms={visibleRooms} category={category} setCategory={setCategory} />}
        {tab === "Availability" && <AvailabilitySection rooms={rooms} bookings={bookings} />}
        {tab === "Bookings" && <BookingSection bookings={bookings} rooms={rooms} updateBooking={updateBooking} roomForm={roomForm} setRoomForm={setRoomForm} onCreate={createBooking} />}
        {tab === "Manage rooms" && <ManageRoomsSection rooms={rooms} onAddRoom={addRoom} onDeleteRoom={deleteRoom} onUpdateRoom={updateRoomDetails} />}
        {tab === "Room maintenance" && <RoomMaintenanceSection rooms={rooms} setRoomStatus={(roomId, status) => { saveRooms(rooms.map((room) => room.id === roomId ? { ...room, status } : room)); showMessage(`${roomId} marked ${status.toLowerCase()}.`); }} />}
        {tab === "Check-in / out" && <BookingSection bookings={bookings} rooms={rooms} updateBooking={updateBooking} roomForm={roomForm} setRoomForm={setRoomForm} onCreate={createBooking} frontDesk />}
        {tab === "Table layout" && <TablesSection tables={tables} setTables={saveTables} />}
        {tab === "Reservations" && <ReservationsSection reservations={reservations} cancelReservation={cancelReservation} tableForm={tableForm} setTableForm={setTableForm} onCreate={createReservation} tables={tables} />}
        {tab === "Manage tables" && <ManageTablesSection tables={tables} onAddTable={addTable} onDeleteTable={deleteTable} />}
      </section>
    </div>
  );
}

function RoomsSection({ rooms, category, setCategory }) {
  return <>
    <div className="rooms-section-heading"><div><p className="section-label">GUEST ACCOMMODATION</p><h2>Room listings</h2><p className="muted">Browse room types, nightly rates and current status.</p></div><label className="rooms-filter">Category<select value={category} onChange={(event) => setCategory(event.target.value)}><option>All categories</option>{roomCategories.map((item) => <option key={item}>{item}</option>)}</select></label></div>
    <div className="room-cards-grid">{rooms.map((room) => <article className="room-grid-card" key={room.id}><div className="room-grid-card-top"><div className="room-symbol">⌂</div><StatusPill status={room.status}/></div><div className="room-list-copy"><b>{room.name}</b><span>{room.id} · {room.category} · Up to {room.guests} guests</span></div><div className="room-grid-card-bottom"><div className="room-price"><b>{inrFormat.format(room.price)}</b><small>per night</small></div></div></article>)}{rooms.length === 0 && <EmptyState text="No rooms in this category."/>}</div>
    <p className="muted small-note">To add rooms, change a nightly rate or remove a room, open the Manage rooms tab.</p>
  </>;
}

function ManageRoomsSection({ rooms, onAddRoom, onDeleteRoom, onUpdateRoom }) {
  const [addOpen, setAddOpen] = useState(false);
  const [newRoom, setNewRoom] = useState({ name: "", category: "Standard", guests: "2", price: "" });
  const [editingRoom, setEditingRoom] = useState("");
  const [roomDraft, setRoomDraft] = useState({ name: "", price: "" });

  function submitNewRoom(event) {
    event.preventDefault();
    if (!onAddRoom(newRoom)) return;
    setNewRoom({ name: "", category: "Standard", guests: "2", price: "" });
    setAddOpen(false);
  }

  return <>
    <div className="rooms-section-heading"><div><p className="section-label">ROOM SETTINGS</p><h2>Manage rooms</h2><p className="muted">Add or remove rooms and set a separate nightly rate for each one.</p></div><button className="button-primary" type="button" onClick={() => setAddOpen((open) => !open)}>{addOpen ? "Cancel" : "＋ Add room"}</button></div>
    {addOpen && <form className="rooms-booking-form add-room-form" onSubmit={submitNewRoom}>
      <label>Room name<input value={newRoom.name} onChange={(event) => setNewRoom({ ...newRoom, name: event.target.value })} maxLength={60} placeholder="e.g. Lake View Deluxe" required/></label>
      <label>Category<select value={newRoom.category} onChange={(event) => setNewRoom({ ...newRoom, category: event.target.value })}>{roomCategories.map((item) => <option key={item}>{item}</option>)}</select></label>
      <label>Guests<select value={newRoom.guests} onChange={(event) => setNewRoom({ ...newRoom, guests: event.target.value })}>{[1,2,3,4,5,6].map((count) => <option key={count}>{count}</option>)}</select></label>
      <label>Nightly rate (₹)<input type="number" min="1000" max="1000000" step="100" value={newRoom.price} onChange={(event) => setNewRoom({ ...newRoom, price: event.target.value })} placeholder="15000" required/></label>
      <button className="button-primary" type="submit">Save room</button>
    </form>}
    <div className="room-cards-grid">{rooms.map((room) => <article className="room-grid-card" key={room.id}><div className="room-grid-card-top"><div className="room-symbol">⌂</div><StatusPill status={room.status}/></div><div className="room-list-copy"><b>{room.name}</b><span>{room.id} · {room.category} · Up to {room.guests} guests</span></div><div className="room-grid-card-bottom">{editingRoom === room.id ? <form className="rate-edit-form room-edit-form" onSubmit={(event) => { event.preventDefault(); if (onUpdateRoom(room.id, roomDraft)) setEditingRoom(""); }}><label className="room-name-field">Room name<input aria-label={`Room name for ${room.id}`} value={roomDraft.name} onChange={(event) => setRoomDraft({ ...roomDraft, name: event.target.value })} maxLength={60} required/></label><label>Nightly rate (₹)<input aria-label={`Nightly rate for ${room.id}`} type="number" min="1000" max="1000000" step="100" value={roomDraft.price} onChange={(event) => setRoomDraft({ ...roomDraft, price: event.target.value })} required/></label><button className="text-button" type="submit">Save</button><button className="text-button" type="button" onClick={() => setEditingRoom("")}>Cancel</button></form> : <><div className="room-price"><b>{inrFormat.format(room.price)}</b><small>per night</small></div><div className="room-card-actions"><button className="text-button" type="button" onClick={() => { setEditingRoom(room.id); setRoomDraft({ name: room.name, price: String(room.price) }); }}>Edit room</button><button className="text-button danger-button" type="button" onClick={() => onDeleteRoom(room)}>Delete</button></div></>}</div></article>)}{rooms.length === 0 && <EmptyState text="No rooms have been added yet."/>}</div>
    <p className="muted small-note">Room prices are in Indian rupees (₹) per night. Rooms with active bookings cannot be deleted.</p>
  </>;
}

function RoomMaintenanceSection({ rooms, setRoomStatus }) {
  const needsAttention = rooms.filter((room) => room.status === "Cleaning" || room.status === "Maintenance").length;
  return <>
    <div className="rooms-section-heading"><div><p className="section-label">HOUSEKEEPING</p><h2>Room maintenance</h2><p className="muted">Update cleaning and maintenance status. Booked or occupied rooms can be updated through bookings.</p></div><span className="sample-label">{needsAttention} need attention</span></div>
    <div className="rooms-list">{rooms.map((room) => {
      // Active stays are locked here; their status follows the booking check-in/out flow.
      const locked = ["Booked", "Reserved", "Occupied"].includes(room.status);
      return <article className="room-list-card" key={room.id}><div className="room-symbol">⌂</div><div className="room-list-copy"><b>{room.id} · {room.name}</b><span>{room.category} · Up to {room.guests} guests</span></div><label className="room-status-control">Room status<select value={room.status} disabled={locked} onChange={(event) => setRoomStatus(room.id, event.target.value)} aria-label={`Maintenance status for ${room.id}`}>{roomStatuses.map((status) => <option key={status}>{status}</option>)}</select></label></article>;
    })}</div>
  </>;
}

function AvailabilitySection({ rooms, bookings }) {
  const [selectedDate, setSelectedDate] = useState(today);
  const anchor = new Date(`${selectedDate}T12:00:00`); anchor.setDate(anchor.getDate() - 2);
  const days = Array.from({ length: 7 }, (_, index) => { const day = new Date(anchor); day.setDate(anchor.getDate() + index); return day; });
  return <><div className="rooms-section-heading"><div><p className="section-label">ROOM PLANNER</p><h2>Availability dashboard</h2><p className="muted">Choose a date to see upcoming guest stays.</p></div><label className="rooms-filter">Week of<input type="date" value={selectedDate} onChange={(event) => setSelectedDate(event.target.value)}/></label></div><div className="availability-table-wrap"><table className="staff-table availability-table"><thead><tr><th>ROOM</th>{days.map((day, i) => <th key={i}>{day.toLocaleDateString("en-US", { weekday: "short", day: "numeric" })}</th>)}</tr></thead><tbody>{rooms.map((room) => <tr key={room.id}><td><b>{room.id}</b><small className="room-table-category">{room.category}</small></td>{days.map((day, i) => { const date = day.toISOString().slice(0, 10); const stay = bookings.find((booking) => booking.room === room.id && booking.status !== "Checked out" && date >= booking.checkIn && date < booking.checkOut); return <td key={i} className={date === today ? "availability-today" : ""}>{stay ? <span className="stay-cell" title={stay.guest}>{stay.guest.split(" ")[0]}</span> : <span className="free-cell">Free</span>}</td>; })}</tr>)}</tbody></table></div></>;
}

function BookingSection({ bookings, rooms, updateBooking, roomForm, setRoomForm, onCreate, frontDesk = false }) {
  return <><div className="rooms-section-heading"><div><p className="section-label">GUEST STAYS</p><h2>{frontDesk ? "Check-in & check-out" : "Room bookings"}</h2><p className="muted">{frontDesk ? "Update guest arrival and departure status." : "Review saved room bookings and their status."}</p></div></div>
    <form className="rooms-booking-form" onSubmit={onCreate}>
      <label>Guest name<input value={roomForm.guest} onChange={(event) => setRoomForm({ ...roomForm, guest: event.target.value })} placeholder="Guest full name" required maxLength={60}/></label>
      <label>Available room<select value={roomForm.room} onChange={(event) => setRoomForm({ ...roomForm, room: event.target.value })} required><option value="">Choose a room</option>{rooms.filter((room) => room.status === "Available").map((room) => <option key={room.id} value={room.id}>{room.id} · {room.name}</option>)}</select></label>
      <label>Check-in<input type="date" min={today} value={roomForm.checkIn} onChange={(event) => setRoomForm({ ...roomForm, checkIn: event.target.value })} required/></label>
      <label>Check-out<input type="date" min={roomForm.checkIn} value={roomForm.checkOut} onChange={(event) => setRoomForm({ ...roomForm, checkOut: event.target.value })} required/></label>
      <button className="button-primary" type="submit">＋ New booking</button>
    </form>
    {bookings.length ? <div className="availability-table-wrap"><table className="staff-table"><thead><tr><th>GUEST</th><th>ROOM</th><th>DATES</th><th>STATUS</th><th>ACTION</th></tr></thead><tbody>{bookings.map((booking) => <tr key={booking.id}><td><b>{booking.guest}</b><small className="room-table-category">{booking.id}</small></td><td>{booking.room}<small className="room-table-category">{booking.category}</small></td><td>{booking.checkIn} → {booking.checkOut}</td><td><StatusPill status={booking.status}/></td><td>{booking.status === "Confirmed" ? <button className="text-button" type="button" onClick={() => updateBooking(booking, "Checked in")}>Check in</button> : booking.status === "Checked in" ? <button className="text-button" type="button" onClick={() => updateBooking(booking, "Checked out")}>Check out</button> : <span className="muted">Complete</span>}</td></tr>)}</tbody></table></div> : <EmptyState text="No bookings yet. Use the form above to add the first stay."/>}
  </>;
}

function TablesSection({ tables, setTables }) {
  const cycle = (status) => status === "Available" ? "Reserved" : status === "Reserved" ? "Occupied" : "Available";
  const areas = getTableAreas(tables);
  return <>
    <div className="rooms-section-heading"><div><p className="section-label">DINING FLOOR</p><h2>Restaurant table layout</h2><p className="muted">Select a table to change its demo status.</p></div><div className="table-status-legend"><StatusPill status="Available"/><StatusPill status="Reserved"/><StatusPill status="Occupied"/></div></div>
    {areas.length ? <div className="floor-grid">{areas.map((area) => <section className="floor-area card" key={area}><h3>{area}</h3><div className="floor-area-tables">{tables.filter((table) => table.area === area).map((table) => <button type="button" key={table.id} className={`floor-table floor-${table.status.toLowerCase()}`} aria-label={`${table.id}, ${table.seats} seats, ${table.status}. Select to change status.`} onClick={() => setTables(tables.map((item) => item.id === table.id ? { ...item, status: cycle(item.status) } : item))}><b>{table.id}</b><span>{table.seats} seats</span><small>{table.status}</small></button>)}</div></section>)}</div> : <EmptyState text="No table areas yet. Add a table from Manage tables to create its dining area."/>}
    <p className="muted small-note">To add or remove tables, open the Manage tables tab. Tables do not have prices.</p>
  </>;
}

function ManageTablesSection({ tables, onAddTable, onDeleteTable }) {
  const [addOpen, setAddOpen] = useState(false);
  const [newTable, setNewTable] = useState({ area: "", seats: "2" });
  function submitNewTable(event) {
    event.preventDefault();
    if (!onAddTable(newTable)) return;
    setNewTable({ area: "", seats: "2" });
    setAddOpen(false);
  }
  return <>
    <div className="rooms-section-heading"><div><p className="section-label">TABLE SETTINGS</p><h2>Manage tables</h2><p className="muted">Add tables to a dining area or remove tables that are no longer needed.</p></div><button className="button-primary" type="button" onClick={() => setAddOpen((open) => !open)}>{addOpen ? "Cancel" : "＋ Add table"}</button></div>
    {addOpen && <form className="rooms-booking-form add-table-form" onSubmit={submitNewTable}>
      <label>Dining area<input value={newTable.area} onChange={(event) => setNewTable({ ...newTable, area: event.target.value })} maxLength={40} placeholder="e.g. Rooftop or Garden" required/></label>
      <label>Seats<select value={newTable.seats} onChange={(event) => setNewTable({ ...newTable, seats: event.target.value })}>{[2, 4, 6].map((count) => <option key={count}>{count}</option>)}</select></label>
      <button className="button-primary" type="submit">Save table</button>
    </form>}
    {tables.length ? <div className="availability-table-wrap"><table className="staff-table table-management-grid"><thead><tr><th>TABLE ID</th><th>DINING AREA</th><th>SEATS</th><th>STATUS</th><th>ACTION</th></tr></thead><tbody>{tables.map((table) => <tr key={table.id}><td><b>{table.id}</b></td><td>{table.area}</td><td>{table.seats}</td><td><StatusPill status={table.status}/></td><td><button type="button" className="text-button danger-button" onClick={() => onDeleteTable(table)}>Delete</button></td></tr>)}</tbody></table></div> : <EmptyState text="No tables have been added yet."/>}
    <p className="muted small-note">Cancel a confirmed reservation before deleting its table. Tables do not have prices.</p>
  </>;
}

function ReservationsSection({ reservations, cancelReservation, tableForm, setTableForm, onCreate, tables }) {
  return <><div className="rooms-section-heading"><div><p className="section-label">DINING HISTORY</p><h2>Table reservations</h2><p className="muted">View and manage dining reservations.</p></div></div>
    <form className="rooms-booking-form" onSubmit={onCreate}>
      <label>Guest name<input value={tableForm.guest} onChange={(event) => setTableForm({ ...tableForm, guest: event.target.value })} placeholder="Guest full name" required maxLength={60}/></label>
      <label>Date<input type="date" min={today} value={tableForm.date} onChange={(event) => setTableForm({ ...tableForm, date: event.target.value })} required/></label>
      <label>Time<input type="time" value={tableForm.time} onChange={(event) => setTableForm({ ...tableForm, time: event.target.value })} required/></label>
      <label>Party size<select value={tableForm.guests} onChange={(event) => setTableForm({ ...tableForm, guests: event.target.value, table: "" })}>{[1,2,3,4,5,6].map((size) => <option key={size}>{size}</option>)}</select></label>
      <label>Table<select value={tableForm.table} onChange={(event) => setTableForm({ ...tableForm, table: event.target.value })} required><option value="">Choose a table</option>{tables.filter((table) => table.status === "Available" && table.seats >= Number(tableForm.guests)).map((table) => <option key={table.id} value={table.id}>{table.id} · {table.seats} seats · {table.area}</option>)}</select></label>
      <button className="button-primary" type="submit">＋ Reserve table</button>
    </form>
    {reservations.length ? <div className="availability-table-wrap"><table className="staff-table"><thead><tr><th>GUEST</th><th>DATE & TIME</th><th>TABLE</th><th>PARTY</th><th>STATUS</th><th>ACTION</th></tr></thead><tbody>{reservations.map((reservation) => <tr key={reservation.id}><td><b>{reservation.guest}</b><small className="room-table-category">{reservation.id}</small></td><td>{reservation.date}<small className="room-table-category">{reservation.time}</small></td><td>{reservation.table}</td><td>{reservation.guests}</td><td><StatusPill status={reservation.status}/></td><td>{reservation.status === "Confirmed" ? <button type="button" className="text-button" onClick={() => cancelReservation(reservation)}>Cancel</button> : <span className="muted">—</span>}</td></tr>)}</tbody></table></div> : <EmptyState text="No table reservations yet."/>}
  </>;
}

function StatusPill({ status }) { return <span className={`rooms-status rooms-status-${status.toLowerCase().replaceAll(" ", "-")}`}>{status}</span>; }
function EmptyState({ text }) { return <p className="rooms-empty muted">{text}</p>; }
