# Rooms & Tables booking flow

## Room stay

1. Browse room listings and choose a category.
2. Check the availability calendar for the intended dates.
3. Enter the guest name, room, check-in date, and check-out date in Room bookings.
4. Validate that check-out is after check-in and that the dates do not overlap another stay for the same room.
5. Save the booking as Confirmed in browser LocalStorage; the room becomes Booked.
6. On arrival, mark the booking Checked in; the room becomes Occupied.
7. On departure, mark it Checked out; the room moves to Cleaning.
8. Use the Room maintenance tab to mark rooms Available, Cleaning, or under Maintenance. Booked, Reserved, and Occupied rooms are managed through their booking status.

## Restaurant table

1. Review available tables by dining area and seating capacity.
2. Enter the guest, date, time, party size, and an available table.
3. Validate that the chosen table has enough seats.
4. Save the reservation to browser LocalStorage and mark the table Reserved.
5. Review or cancel reservations in the reservation history.

All records are sample data stored only in the current browser. No backend or payment processing is used.

## Demo security limits

- Form handlers trim and validate guest names, dates, party size, room availability, and table capacity.
- Browser storage is treated as untrusted input; malformed records are ignored.
- React renders guest-provided text as text, so it is not interpreted as HTML.
- This demo has no sign-in or server-side access control. LocalStorage can be edited by the browser user; do not store passwords, payment details, or private customer information here.
- Production use would require server-side authentication and validation, HTTPS, and deployment security headers.
