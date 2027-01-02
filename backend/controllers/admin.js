// Admin: all bookings, statistics and status changes.
import pool from "../db/pool.js";
import { fail } from "../middleware/errors.js";
import { toBooking } from "./bookings.js";
import { peakSql } from "../db/stock.js";

const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Addis_Ababa" });

// The allowed status changes.
const NEXT = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["active", "cancelled"],
  active: ["returned"],
};

export async function allBookings(req, res) {
  const { rows } = await pool.query(
    `SELECT k.*, b.title, b.author FROM bookings k
     JOIN books b ON b.id = k.book_id ORDER BY k.created_at DESC`);
  res.json(rows.map(toBooking));
}

// FILTER counts only the rows that match its condition.
export async function stats(req, res) {
  const { rows } = await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM books)::int AS total_books,
       (SELECT COALESCE(SUM(total_copies), 0) FROM books)::int AS total_copies,
       COUNT(*) FILTER (WHERE status IN ('confirmed','active')
         AND start_date <= $1 AND end_date > $1)::int AS occupied_today,
       COUNT(*) FILTER (WHERE status = 'pending')::int AS pending,
       COUNT(*) FILTER (WHERE status = 'active')::int AS active,
       COALESCE(SUM(total_price) FILTER (WHERE status IN ('active','returned')), 0) AS revenue
     FROM bookings`,
    [today()]
  );
  const { total_copies, ...s } = rows[0];
  res.json({ ...s, available_copies: Math.max(0, total_copies - s.occupied_today) });
}

export async function setStatus(req, res) {
  const status = req.body?.status;
  // A transaction needs ONE connection: all steps succeed, or none.
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    // FOR UPDATE locks the row until COMMIT or ROLLBACK.
    const found = await client.query("SELECT * FROM bookings WHERE id = $1 FOR UPDATE",
      [Number(req.params.id) || 0]);
    const k = found.rows[0] || fail("Booking not found", 404);
    if (!NEXT[k.status]?.includes(status)) fail(`Cannot change ${k.status} to ${status}`);

    if (status === "confirmed") {
      // lock the book so two confirmations can't take the last copy together
      const book = await client.query(
        "SELECT total_copies FROM books WHERE id = $1 FOR UPDATE", [k.book_id]);
      const used = await client.query(
        `SELECT ${peakSql("$1", "$3::date", "$4::date", "$2")} AS n`,
        [k.book_id, k.id, k.start_date, k.end_date]);
      if (used.rows[0].n >= book.rows[0].total_copies) fail("No free copy for these dates");
    }

    const { rows } = await client.query(
      "UPDATE bookings SET status = $1 WHERE id = $2 RETURNING *", [status, k.id]);
    await client.query("COMMIT");
    res.json(toBooking(rows[0]));
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    // Always return the connection to the pool.
    client.release();
  }
}