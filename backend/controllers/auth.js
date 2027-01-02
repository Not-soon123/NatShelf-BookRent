// Register, login and current user.
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "../db/pool.js";
import { fail } from "../middleware/errors.js";

const clean = (x) => (x ?? "").toString().trim();

// Remove the hash before replying. The token holds only the user id.
const session = ({ password, created_at, ...user }) => ({
  token: jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: "7d" }),
  user,
});

// Always validate on the server: requests can skip your frontend.
export async function register(req, res) {
  const body = req.body ?? {};
  const name = clean(body.name);
  const email = clean(body.email).toLowerCase();
  const phone = clean(body.phone).replace(/[\s-]/g, "");
  const password = String(body.password ?? "");

  if (!name) fail("Enter your name");
  if (!email.includes("@")) fail("Enter a valid email");
  if (phone && !/^\+?\d{9,15}$/.test(phone)) fail("Enter a valid phone number");
  if (password.length < 8) fail("Password must be at least 8 characters");
  if (password !== body.confirmPassword) fail("Passwords do not match");

  const hash = await bcrypt.hash(password, 10);
  const { rows } = await pool.query(
    // $1, $2 are placeholders. They prevent SQL injection.
    `INSERT INTO users (name, email, phone, password) VALUES ($1, $2, $3, $4)
     ON CONFLICT (email) DO NOTHING RETURNING *`,
    [name, email, phone, hash]
  );
  if (!rows[0]) fail("An account with this email already exists");
  res.status(201).json(session(rows[0]));
}

export async function login(req, res) {
  const email = clean(req.body?.email).toLowerCase();
  const { rows } = await pool.query("SELECT * FROM users WHERE email = $1", [email]);
  const ok = rows[0] && (await bcrypt.compare(String(req.body?.password ?? ""), rows[0].password));
  // Same message for wrong email or password, so emails are not revealed.
  if (!ok) fail("Incorrect email or password", 401);
  res.json(session(rows[0]));
}

export function me(req, res) {
  res.json({ user: req.user });
}