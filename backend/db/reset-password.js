// Updates the admin's email and password from .env.
// Run from the backend folder: node --env-file=.env db/reset-password.js
import bcrypt from "bcryptjs";
import pool from "./pool.js";

const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_EMAIL || (ADMIN_PASSWORD ?? "").length < 8)
  throw new Error("Set ADMIN_EMAIL and an ADMIN_PASSWORD of 8+ characters in .env");

const hash = await bcrypt.hash(ADMIN_PASSWORD, 10);
const result = await pool.query(
  "UPDATE users SET email = $1, password = $2 WHERE role = 'admin'",
  [ADMIN_EMAIL.toLowerCase(), hash]
);

console.log(result.rowCount ? "Admin updated" : "No admin found, run: npm run seed");
await pool.end();
