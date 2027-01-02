// Books: list, view, add, edit, delete and cover image.
import pool from "../db/pool.js";
import { fail } from "../middleware/errors.js";
import { peakSql } from "../db/stock.js";

const clean = (x) => (x ?? "").toString().trim();
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Addis_Ababa" });
// Rejects bad formats and impossible dates such as 2027-02-31.
const isDate = (x) =>
  /^\d{4}-\d{2}-\d{2}$/.test(x ?? "") && !isNaN(Date.parse(x)) &&
  new Date(x).toISOString().slice(0, 10) === x;

// each book, a short cover link, and how many copies are free between two dates
// available = total copies - the most copies out on any one day in the range.
const WITH_STOCK = `
  SELECT b.*,
  CASE WHEN b.cover_image IS NOT NULL
    THEN '/books/' || b.id || '/cover?v=' || left(md5(b.cover_image), 8)
  END AS cover_image,
  GREATEST(0, b.total_copies - ${peakSql("b.id", "$1::date", "COALESCE($2::date, $1::date + 1)")})::int AS available_copies
  FROM books b`;
  
// Returns the values in the same order as the SQL placeholders.
function checkBook(body = {}) {
  const title = clean(body.title), author = clean(body.author), subject = clean(body.subject);
  const copies = Number(body.total_copies), price = Number(body.daily_price);
  if (!title || !author || !subject) fail("Title, author and category are required");
  if (!Number.isInteger(copies) || copies < 0) fail("Copies must be a whole number, 0 or more");
  if (!(price >= 0)) fail("Enter a valid daily price");
  return [title, author, clean(body.description), subject, clean(body.course_code) || null,
    clean(body.cover_image) || null, copies, price, clean(body.condition) || "Good"];
}

export async function listBooks(req, res) {
  const { rows } = await pool.query(`${WITH_STOCK} ORDER BY b.created_at DESC`, [today(), null]);
  res.json(rows);
}

// req.params = from the URL path, req.query = after the ? mark.
export async function getBook(req, res) {
  const { start, end } = req.query;
  const { rows } = await pool.query(`${WITH_STOCK} WHERE b.id = $3`, [
    isDate(start) ? start : today(),
    isDate(end) ? end : null,
    Number(req.params.id) || 0,
  ]);
  res.json(rows[0] || fail("Book not found", 404));
}

export async function createBook(req, res) {
  const { rows } = await pool.query(
    `INSERT INTO books (title, author, description, subject, course_code,
       cover_image, total_copies, daily_price, condition)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
    checkBook(req.body)
  );
  res.status(201).json(rows[0]);
}

export async function updateBook(req, res) {
  const id = Number(req.params.id) || 0;
  const values = checkBook(req.body);

  // don't go below the copies already promised on any date
  // Finds the busiest reserved day for this book.
  const peak = await pool.query(
    `SELECT COALESCE(MAX(n), 0)::int AS peak FROM (
       SELECT COUNT(*) AS n FROM bookings a
       JOIN bookings c ON c.book_id = a.book_id AND c.status IN ('confirmed','active')
         AND c.start_date <= a.start_date AND c.end_date > a.start_date
       WHERE a.book_id = $1 AND a.status IN ('confirmed','active')
       GROUP BY a.id) t`,
    [id]
  );
  const needed = peak.rows[0].peak;
  if (values[6] < needed) fail(`At least ${needed} copies are already reserved during overlapping dates`);

  const { rows } = await pool.query(
    `UPDATE books SET title=$1, author=$2, description=$3, subject=$4, course_code=$5,
       -- New picture: replace. Empty: remove. Short link: keep the old one.
       cover_image = CASE
         WHEN $6::text IS NULL THEN NULL
         WHEN $6::text LIKE 'data:%' THEN $6::text
         ELSE cover_image
       END,
       total_copies=$7, daily_price=$8, condition=$9
     WHERE id=$10 RETURNING *`,
    [...values, id]
  );
  res.json(rows[0] || fail("Book not found", 404));
}

// Keep booking history: a booked book cannot be deleted.
export async function deleteBook(req, res) {
  const id = Number(req.params.id) || 0;
  const used = await pool.query("SELECT 1 FROM bookings WHERE book_id = $1 LIMIT 1", [id]);
  if (used.rows.length) fail("This book has booking history and cannot be deleted. Set its copies to 0 instead.");
  await pool.query("DELETE FROM books WHERE id = $1", [id]);
  res.json({});
}

// Turns the stored text back into an image file.
export async function getCover(req, res) {
  const { rows } = await pool.query(
    "SELECT cover_image FROM books WHERE id = $1", [Number(req.params.id) || 0]);

  // split "data:image/jpeg;base64,...." into the type and the data
  const match = rows[0]?.cover_image?.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
  if (!match) fail("Cover not found", 404);

  res.set("Content-Type", match[1]);
  res.set("Cache-Control", "public, max-age=31536000, immutable"); // browser keeps it
  res.send(Buffer.from(match[2], "base64"));
}