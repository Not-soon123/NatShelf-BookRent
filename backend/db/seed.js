// Run once with: npm run seed. Safe to run again (nothing is duplicated).
import bcrypt from "bcryptjs";
import pool from "./pool.js";
import { SEED_BOOKS } from "../../frontend/src/data.js";

const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_NAME || !ADMIN_EMAIL || (ADMIN_PASSWORD ?? "").length < 8)
  throw new Error("Set ADMIN_NAME, ADMIN_EMAIL and an ADMIN_PASSWORD of 8+ characters in .env");

// Store a hash, not the password. 10 = how slow (hard to guess) it is.
const hash = await bcrypt.hash(ADMIN_PASSWORD, 10);

await pool.query(
  `INSERT INTO users (name, email, password, role)
   VALUES ($1, $2, $3, 'admin') ON CONFLICT (email) DO NOTHING`,
  [ADMIN_NAME, ADMIN_EMAIL.toLowerCase(), hash]
);

// Add sample books only if the table is empty.
const { rows } = await pool.query("SELECT COUNT(*) FROM books");
if (rows[0].count === "0") {
  for (const b of SEED_BOOKS) {
    await pool.query(
      `INSERT INTO books (title, author, description, subject, course_code,
         total_copies, daily_price, condition, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [b.title, b.author, b.description, b.subject, b.course_code,
       b.total_copies, b.daily_price, b.condition, b.created_at]
    );
  }
}

console.log("Seed finished");
await pool.end();