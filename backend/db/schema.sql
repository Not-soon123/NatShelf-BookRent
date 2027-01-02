-- Tables. One user has many bookings; one book has many bookings.
CREATE TABLE users (
  -- SERIAL: numbers itself 1, 2, 3... PRIMARY KEY: unique id of a row.
  id          SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  email       TEXT NOT NULL UNIQUE,
  phone       TEXT,
  password    TEXT NOT NULL,   -- stores the hash, never the real password
  role        TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE books (
  id            SERIAL PRIMARY KEY,
  title         TEXT NOT NULL,
  author        TEXT NOT NULL,
  description   TEXT,
  subject       TEXT NOT NULL,   -- category
  course_code   TEXT,            -- language (name used by your frontend)
  cover_image   TEXT,
  total_copies  INTEGER NOT NULL CHECK (total_copies >= 0),
  daily_price   NUMERIC(10,2) NOT NULL CHECK (daily_price >= 0),
  condition     TEXT NOT NULL DEFAULT 'Good',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE bookings (
  id                 SERIAL PRIMARY KEY,
  booking_reference  TEXT NOT NULL UNIQUE,
  -- REFERENCES = foreign key: the book and user must exist.
  book_id            INTEGER NOT NULL REFERENCES books(id),
  user_id            INTEGER NOT NULL REFERENCES users(id),
  customer_name      TEXT NOT NULL,
  phone_number       TEXT NOT NULL,
  email              TEXT,
  block              TEXT NOT NULL,
  dorm_number        TEXT NOT NULL,
  start_date         DATE NOT NULL,
  end_date           DATE NOT NULL,
  total_price        NUMERIC(10,2) NOT NULL,
  status             TEXT NOT NULL DEFAULT 'pending'
                     CHECK (status IN ('pending','confirmed','active','returned','cancelled')),
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (end_date > start_date)
);