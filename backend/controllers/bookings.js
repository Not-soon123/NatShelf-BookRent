// Reservations made by users.
import crypto from "node:crypto";
import pool from "../db/pool.js";
import { fail } from "../middleware/errors.js";
import { peakSql } from "../db/stock.js";

// 30 minutes in milliseconds.
const EDIT_MS = 30 * 60 * 1000;
const clean = (x) => (x ?? "").toString().trim();
const cleanPhone = (x) => clean(x).replace(/[\s-]/g, "");
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Addis_Ababa" });
// Rejects bad formats and impossible dates such as 2027-02-31.
const isDate = (x) =>
  /^\d{4}-\d{2}-\d{2}$/.test(x ?? "") && !isNaN(Date.parse(x)) &&
  new Date(x).toISOString().slice(0, 10) === x;

// your frontend's edit timer needs created_at as a number
export const toBooking = (k) => ({ ...k, created_at: k.created_at.getTime() });

// checks the form and the free copies, then returns the clean values
// Shared by create and edit, so the rules are written only once.
// skipId ignores the booking being edited.
async function checkOrder(body, bookId, skipId = 0) {
  const phone = cleanPhone(body.phone_number);
  const block = clean(body.block), dorm = clean(body.dorm_number);
  const { start_date: start, end_date: end } = body;

  if (!/^\+?\d{9,15}$/.test(phone)) fail("Enter a valid phone number");
  if (!block || !dorm) fail("Enter your block and dorm number");
  if (!isDate(start) || start < today()) fail("Start date cannot be in the past");
  if (!isDate(end) || end <= start) fail("Return date must be after start date");

  const { rows } = await pool.query(
    `SELECT total_copies, daily_price,
       ${peakSql("books.id", "$2::date", "$3::date", "$4")} AS used
     FROM books WHERE id = $1`,
    [bookId, start, end, skipId]
  );
  const book = rows[0] || fail("Book not found", 404);
  if (book.used >= book.total_copies) fail("No copies available for the selected dates");

  // The server calculates the price. Never trust a price from the browser.
  const days = Math.round((Date.parse(end) - Date.parse(start)) / 864e5);
  return { phone, block, dorm, start, end, total: days * book.daily_price };
}

// New bookings are pending: a copy is held only after the admin confirms.
export async function createBooking(req, res) {
  const body = req.body ?? {};
  const name = clean(body.customer_name);
  const bookId = Number(body.book_id) || 0;
  if (!name) fail("Enter your name");
  const o = await checkOrder(body, bookId);

  const reference = "BK-" + crypto.randomBytes(4).toString("hex").toUpperCase();
  const { rows } = await pool.query(
    `INSERT INTO bookings (booking_reference, book_id, user_id, customer_name,
       phone_number, email, block, dorm_number, start_date, end_date, total_price)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
    [reference, bookId, req.user.id, name, o.phone, clean(body.email) || null,
     o.block, o.dorm, o.start, o.end, o.total]
  );
  res.status(201).json(toBooking(rows[0]));
}

// user_id in the WHERE stops users editing other people's orders.
export async function editBooking(req, res) {
  const { rows } = await pool.query("SELECT * FROM bookings WHERE id = $1 AND user_id = $2",
    [Number(req.params.id) || 0, req.user.id]);
  const k = rows[0] || fail("Booking not found", 404);
  if (k.status !== "pending") fail(`This order can no longer be edited because it is ${k.status}`);
  if (Date.now() - k.created_at.getTime() > EDIT_MS) fail("The time to edit this order has ended");

  const o = await checkOrder(req.body ?? {}, k.book_id, k.id);
  const updated = await pool.query(
    `UPDATE bookings SET phone_number=$1, block=$2, dorm_number=$3,
       start_date=$4, end_date=$5, total_price=$6 WHERE id=$7 RETURNING *`,
    [o.phone, o.block, o.dorm, o.start, o.end, o.total, k.id]
  );
  res.json(toBooking(updated.rows[0]));
}

const WITH_BOOK = `SELECT k.*, b.title, b.author FROM bookings k JOIN books b ON b.id = k.book_id`;

export async function myBookings(req, res) {
  const { rows } = await pool.query(
    `${WITH_BOOK} WHERE k.user_id = $1 ORDER BY k.created_at DESC`, [req.user.id]);
  res.json(rows.map(toBooking));
}

export async function lookupBooking(req, res) {
  const { rows } = await pool.query(
    `${WITH_BOOK} WHERE k.booking_reference = $1 AND k.phone_number = $2`,
    [clean(req.query.ref).toUpperCase(), cleanPhone(req.query.phone)]);
  res.json(toBooking(rows[0] || fail("No booking matches that reference and phone number", 404)));
}