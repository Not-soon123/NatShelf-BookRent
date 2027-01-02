
import EditOrder from "./EditOrder";
import { useState, useEffect, useId } from "react";
import { Eye, EyeOff, ArrowLeft, BookOpen } from "lucide-react";
import { useAuth } from "./auth";
import { api, etb } from "./api";
import { Empty, ErrorBox, Skeleton } from "./ui";

// Safely determine where the user should go after authentication.
const nextOf = () => {
  const n = new URLSearchParams(
    location.hash.split("?")[1] || ""
  ).get("next");

  return n && n.startsWith("#/") && !/^#\/(login|register)/.test(n)
    ? n
    : "#/";
};

// Protect pages that require authentication.
export function RequireLogin({ children }) {
  const { user, ready } = useAuth();

  useEffect(() => {
    if (ready && !user && location.hash !== "#/") {
      location.hash =
        "#/login?next=" +
        encodeURIComponent(location.hash.split("?")[0]);
    }
  }, [ready, user]);

  return ready && user ? (
    children
  ) : (
    <div className="wrap py-12">
      <Skeleton n={1} />
    </div>
  );
}

// Protect pages that require administrator privileges.
export function RequireAdmin({ children }) {
  const { user } = useAuth();

  return (
    <RequireLogin>
      {user?.role === "admin" ? (
        children
      ) : (
        <div className="mx-auto max-w-md px-4 py-16 text-center">
          <h1 className="text-2xl font-bold text-primary">
            Admins only
          </h1>

          <p className="mt-2 text-text-muted">
            Your account does not have access to this page.
          </p>

          <a href="#/" className="btn mt-5">
            Back to home
          </a>
        </div>
      )}
    </RequireLogin>
  );
}

// Reusable floating-label input.
function Field({ label, children, ...input }) {
  const id = useId();

  return (
    <div className={`auth-field ${children ? "with-eye" : ""}`}>
      <input
        id={id}
        placeholder=" "
        {...input}
      />

      <label htmlFor={id}>{label}</label>

      {children}
    </div>
  );
}

// Login and registration page.
export function AuthPage({ mode, toast }) {
  const reg = mode === "register";

  const { user, login, register } = useAuth();

  const [f, setF] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });

  const [show, setShow] = useState(false);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  // Redirect already authenticated users.
  useEffect(() => {
    if (user) {
      location.hash = nextOf();
    }
  }, [user]);

  // Update form values.
  const set = (key) => (e) => {
    const value = e.target.value;

    setF((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  // Submit login or registration.
  const submit = async (e) => {
    e.preventDefault();

    setErr("");
    setBusy(true);

    try {
      if (reg) {
        if (f.password !== f.confirmPassword) {
          throw new Error("Passwords do not match.");
        }

        await register(f);
      } else {
        await login(f.email, f.password);
      }

      toast(reg ? "Account created" : "Signed in");
    } catch (error) {
      setErr(error.message || "Something went wrong.");
    } finally {
      setBusy(false);
    }
  };

  // Progress indicators for the bookshelf illustration.
  const emailValid = /\S+@\S+\.\S+/.test(f.email);

  const filled = reg
    ? [
        Boolean(f.name.trim()),
        emailValid,
        f.password.length >= 8,
        Boolean(
          f.confirmPassword &&
          f.confirmPassword === f.password
        ),
      ]
    : [
        emailValid,
        Boolean(f.password),
      ];

  return (
    <main className="auth-page">

      {/* Left visual section */}
      <section className="auth-picture">
        <div className="auth-picture-content">

          <a href="#/" className="auth-brand">
            <span className="auth-brand-icon">
              <BookOpen size={25} />
            </span>
            <span>NatShelf</span>
          </a>

          <div className="auth-visual">
            <div className="auth-visual-label">
              YOUR NEXT CHAPTER STARTS HERE
            </div>

            <h2>
              Every book has
              <br />
              a story.
              <br />
              <span>Find yours.</span>
            </h2>

            <p>
              Discover books, reserve your favourites,
              and make reading part of your everyday life.
            </p>

            <div className="auth-books" aria-hidden="true">
              <div className="auth-book book-one">
                <span>READ</span>
              </div>

              <div className="auth-book book-two">
                <span>EXPLORE</span>
              </div>

              <div className="auth-book book-three">
                <span>GROW</span>
              </div>
            </div>
          </div>

          <p className="auth-picture-footer">
            A better way to discover and rent books.
          </p>
        </div>
      </section>

      {/* Right form section */}
      <section className="auth-side">

        <div className="auth-top">
          <a href="#/" className="auth-back">
            <ArrowLeft size={16} />
            Back to home
          </a>
        </div>

        <div className="auth-main">

          <div className="auth-heading">
            <div className="auth-eyebrow">
              {reg ? "JOIN OUR COMMUNITY" : "WELCOME BACK"}
            </div>

            <h1>
              {reg
                ? "Create your account"
                : "Good to see you again."}
            </h1>

            <p>
              {reg
                ? "Create an account and start discovering your next favourite book."
                : "Sign in to manage your reservations and continue reading."}
            </p>
          </div>

          {/* Form progress */}
          <div className="auth-shelf" aria-hidden="true">
            {filled.map((done, i) => (
              <span
                key={mode + i}
                className={done ? "on" : ""}
              />
            ))}
          </div>

          <form
            onSubmit={submit}
            className="auth-form"
          >

            {/* Full name */}
            {reg && (
              <Field
                label="Full name"
                type="text"
                required
                autoComplete="name"
                value={f.name}
                onChange={set("name")}
              />
            )}

            {/* Email */}
            <Field
              label="Email address"
              type="email"
              required
              autoComplete="email"
              value={f.email}
              onChange={set("email")}
            />

            {/* Phone */}
            {reg && (
              <Field
                label="Phone number (optional)"
                type="tel"
                autoComplete="tel"
                value={f.phone}
                onChange={set("phone")}
              />
            )}

            {/* Password */}
            <Field
              label="Password"
              type={show ? "text" : "password"}
              required
              minLength={reg ? 8 : undefined}
              autoComplete={
                reg ? "new-password" : "current-password"
              }
              value={f.password}
              onChange={set("password")}
            >
              <button
                type="button"
                className="auth-eye"
                onClick={() => setShow((previous) => !previous)}
                aria-label={
                  show ? "Hide password" : "Show password"
                }
              >
                {show ? (
                  <EyeOff size={19} />
                ) : (
                  <Eye size={19} />
                )}
              </button>
            </Field>

            {/* Confirm password */}
            {reg && (
              <Field
                label="Confirm password"
                type={show ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                value={f.confirmPassword}
                onChange={set("confirmPassword")}
              />
            )}

            {/* Error message */}
            {err && <ErrorBox msg={err} />}

            {/* Submit */}
            <button
              className="auth-submit"
              disabled={busy}
              type="submit"
            >
              {busy
                ? "Please wait..."
                : reg
                  ? "Create account"
                  : "Sign in"}
            </button>

          </form>

          {/* Switch between login and registration */}
          <p className="auth-switch">
            {reg
              ? "Already have an account?"
              : "Don't have an account?"}

            <a
              href={
                (reg ? "#/login" : "#/register") +
                (location.hash.includes("?")
                  ? "?" + location.hash.split("?")[1]
                  : "")
              }
            >
              {reg ? "Sign in" : "Create an account"}
            </a>
          </p>

          <p className="auth-terms">
            By continuing, you agree to use NatShelf responsibly.
          </p>

        </div>
      </section>
    </main>
  );
}

// Explanation of each booking status.
const STATUS_HELP = {
  pending: "Waiting for the owner to approve your reservation.",
  confirmed: "Approved. We will deliver the book to your dorm.",
  active: "You have rented this book. Please return it by the end date.",
  returned: "The rental has been completed.",
  cancelled: "This reservation was cancelled.",
};

// Account page: displays the user's bookings.
export function Account() {
  const { user } = useAuth();

  const [rows, setRows] = useState();
  const [err, setErr] = useState("");

  // Fetch the current user's bookings from the backend.
  useEffect(() => {
    api("/bookings/mine")
      .then(setRows)
      .catch((error) => setErr(error.message));
  }, []);

  return (
    <div className="page-shell max-w-4xl">

      <h1 className="page-title">
        My bookings
      </h1>

      <p className="mt-1 text-text-muted">
        {user.name} · {user.email}
      </p>

      <div className="mt-6 space-y-3">

        {err ? (
          <ErrorBox msg={err} />

        ) : !rows ? (
          <Skeleton n={1} />

        ) : rows.length === 0 ? (
          <Empty text="You have not reserved any books yet.">
            <a href="#/books" className="btn mt-4">
              Browse books
            </a>
          </Empty>

        ) : (
          rows.map((k) => (
            <div
              key={k.id}
              className="panel grid items-center gap-5 sm:grid-cols-2 sm:p-6"
            >

              {/* Booking information */}
              <div>
                <h2 className="mb-1 text-xl hover:text-accent">
                  <a href={"#/books/" + k.book_id}>
                    {k.title}
                  </a>
                </h2>

                <p className="text-sm text-text-muted">
                  Rental: {k.start_date} → {k.end_date}
                </p>

                <p className="text-sm font-medium text-primary">
                  {etb(k.total_price)} total
                </p>

                <p className="mt-2 font-mono text-sm text-text-muted">
                  {k.booking_reference}
                </p>
              </div>

              {/* Booking status */}
              <div className="max-w-xs">
                <span className={`status ${k.status}`}>
                  {k.status}
                </span>

                <p className="mt-2 text-sm text-text-muted">
                  {STATUS_HELP[k.status] ||
                    "Check with the owner for an update."}
                </p>
              </div>

              {/* Edit booking */}
              <div className="empty:hidden sm:col-span-2">
                <EditOrder
                  k={k}
                  onSaved={(updated) =>
                    setRows((all) =>
                      all.map((r) =>
                        r.id === updated.id
                          ? { ...r, ...updated }
                          : r
                      )
                    )
                  }
                />
              </div>

            </div>
          ))
        )}

      </div>
    </div>
  );
}
