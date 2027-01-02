// Middleware runs before the controller. next() means: continue.
import jwt from "jsonwebtoken";
import pool from "../db/pool.js";
import { fail } from "./errors.js";

// The frontend sends the header "Authorization: Bearer <token>".
export async function requireLogin(req, res, next) {
  const token = req.headers.authorization?.split(" ")[1];
  let id;
  try {
    // verify checks our signature and the expiry date.
    id = jwt.verify(token, process.env.JWT_SECRET).id;
  } catch {
    fail("Please sign in to continue", 401);
  }
  const { rows } = await pool.query(
    "SELECT id, name, email, phone, role FROM users WHERE id = $1", [id]
  );
  req.user = rows[0] || fail("Please sign in to continue", 401);
  next();
}

// 401 = not signed in. 403 = signed in but not allowed.
export function requireAdmin(req, res, next) {
  if (req.user.role !== "admin") fail("Admin access required", 403);
  next();
}