# NatShelf

NatShelf is a web app for renting Amharic and English books at ASTU. The catalog includes fiction, non-fiction, self-improvement and psychology.

> **Status:** Runs locally with its own backend and database. Not deployed yet.

## Features

**Readers**
- Browse books and check availability
- Register and sign in
- Reserve a book for chosen dates
- Edit a pending reservation within 30 minutes
- View their own bookings
- Find a booking by reference and phone number

**Admin**
- Add, edit and delete books, with cover images
- Confirm, cancel, activate and return bookings
- View stats and revenue

## Tech stack

- **Frontend:** React, Vite, Tailwind CSS
- **Backend:** Node.js, Express
- **Database:** PostgreSQL
- **Security:** bcrypt password hashing, JSON Web Tokens

## Project structure

```
frontend/       React app
backend/
  controllers/  request logic
  routes/       API routes
  middleware/   login checks and error handling
  db/           schema, connection and seed data
  app.js        server entry point
```

## Run locally

You need a recent Node.js LTS release and PostgreSQL.

### 1. Database

In `psql`, create the database and tables. Run `\i` with the full path to `schema.sql`, using forward slashes.

```sql
CREATE DATABASE natshelf;
\c natshelf
\i 'path/to/backend/db/schema.sql'
```

### 2. Backend

Copy `backend/.env.example` to `backend/.env` and fill in your values.

| Variable | Meaning |
|---|---|
| `PORT` | Server port (default 5000) |
| `CLIENT_URL` | Frontend address, for example `http://localhost:5173` |
| `DATABASE_URL` | PostgreSQL connection string |
| `ADMIN_NAME` | Admin display name |
| `ADMIN_EMAIL` | Admin sign-in email |
| `ADMIN_PASSWORD` | Admin password (8+ characters) |
| `JWT_SECRET` | Long random text used to sign login tokens |

```sh
cd backend
npm install
npm run seed
npm run dev
```

The seed adds the sample books and an admin account using `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env`.

### 3. Frontend

Open a second terminal.

```sh
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

Copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL` to the backend address.

## Contact settings

Set these in `frontend/.env.local`. They are visible to site visitors.

- `VITE_WHATSAPP`: public number with country code
- `VITE_TELEGRAM`: public username

## API overview

| Route | Purpose |
|---|---|
| `/api/auth` | Register, login, current user |
| `/api/books` | List and manage books |
| `/api/bookings` | Create, edit and find bookings |
| `/api/admin` | All bookings, status changes, stats |

## Design and covers

The default theme is in `frontend/src/themes.css`. Shared styles are in `index.css`, book layouts in `shelf.css`, and cover designs in `covers.css` and `Cover.jsx`. Uploaded covers are stored in the database. Font licenses are in `frontend/public/licenses`.

## Future work

- Deploy the app
- Limit repeated login attempts
- Move cover images to file storage