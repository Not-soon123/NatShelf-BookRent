
import EditOrder from "./EditOrder";
import { useState, useEffect } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "./auth";
import { api, etb, BRAND } from "./api";
import { Empty, ErrorBox, Skeleton, Wordmark } from "./ui";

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

function FormLabel({ t, children }) {
  return (
    <label className="block text-sm font-semibold text-text">
      <span className="mb-1 block">{t}</span>
      {children}
    </label>
  );
}

export function AuthPage({ mode, toast }) {
  const reg = mode === "register";
  const { user, login, register } = useAuth();
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "", confirmPassword: "" }),
    [show, setShow] = useState(false),
    [err, setErr] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    if (user) location.hash = nextOf();
  }, [user]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      reg ? await register(f) : await login(f.email, f.password);
      toast(reg ? "Account created" : "Signed in");
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  };
  // one empty place on the shelf for each required field
  const email = /\S+@\S+\.\S+/.test(f.email);
  const filled = reg
    ? [f.name.trim(), email, f.password.length >= 8, f.confirmPassword && f.confirmPassword === f.password]
    : [email, f.password];
  return (
    <div className="form-shell flex min-h-screen flex-col justify-center">
      <div className="mb-5 flex items-center justify-between">
        <Wordmark />
        <a href="#/" className="text-link">
          Back to home
        </a>
      </div>
      <div className="panel">
        <div className="auth-shelf" aria-hidden="true">
          <i />
          <i />
          <i />
          {filled.map((done, i) => (
            <b key={mode + i} className={done ? "on" : ""} />
          ))}
          <i />
          <i />
        </div>
        <h1 className="form-heading">{reg ? "Create your account" : "Welcome back"}</h1>
        <p className="text-[.95rem] text-text-muted">
          {reg
            ? "Create an account to rent books and keep track of your bookings."
            : "Sign in to rent books and see your bookings."}{" "}
          Fill in the form to complete the shelf.
        </p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          {reg && (
            <FormLabel t="Full name">
              <input
                className="input"
                placeholder="Full name"
                required
                autoComplete="name"
                value={f.name}
                onChange={set("name")}
              />
            </FormLabel>
          )}
          <FormLabel t="Email">
            <input
              className="input"
              placeholder="you@example.com"
              type="email"
              required
              autoComplete="email"
              value={f.email}
              onChange={set("email")}
            />
          </FormLabel>
          {reg && (
            <FormLabel t="Phone (optional)">
              <input
                className="input"
                type="tel"
                autoComplete="tel"
                placeholder="0911223344"
                value={f.phone}
                onChange={set("phone")}
              />
            </FormLabel>
          )}
          <FormLabel t="Password">
            <div className="relative">
              <input
                className="input pr-11"
                type={show ? "text" : "password"}
                required
                minLength={reg ? 8 : undefined}
                autoComplete={reg ? "new-password" : "current-password"}
                value={f.password}
                onChange={set("password")}
              />
              <button
                type="button"
                onClick={() => setShow(!show)}
                aria-label={show ? "Hide password" : "Show password"}
                className="absolute right-0.5 top-1/2 -translate-y-1/2 rounded p-3 text-text-muted hover:text-primary"
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {reg && <span className="mt-1 block text-xs text-text-muted">At least 8 characters.</span>}
          </FormLabel>
          {reg && (
            <FormLabel t="Confirm password">
              <input
                className="input"
                type={show ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                value={f.confirmPassword}
                onChange={set("confirmPassword")}
              />
            </FormLabel>
          )}
          {err && <ErrorBox msg={err} />}
          <button className="btn w-full py-3" disabled={busy}>
            {busy ? "Please wait…" : reg ? "Create account" : "Sign in"}
          </button>
        </form>
        <p className="mt-5 text-center text-sm text-text-muted">
          {reg ? "Already have an account? " : `New to ${BRAND}? `}
          <a
            className="font-semibold text-accent hover:underline"
            href={
              (reg ? "#/login" : "#/register") +
              (location.hash.includes("?") ? "?" + location.hash.split("?")[1] : "")
            }
          >
            {reg ? "Sign in" : "Create an account"}
          </a>
        </p>
      </div>
    </div>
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
