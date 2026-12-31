import EditOrder from "./EditOrder";
import { useState, useEffect, useId } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff } from "lucide-react";
import { useAuth } from "./auth";
import { api, BRAND, etb } from "./api";
import { chatLinks, Empty, ErrorBox, Skeleton, Wordmark } from "./ui";

const nextOf = () => {
  const n = new URLSearchParams(location.hash.split("?")[1] || "").get("next");
  return n && n.startsWith("#/") && !/^#\/(login|register)/.test(n) ? n : "#/";
};

export function RequireLogin({ children }) {
  const { user, ready } = useAuth();
  useEffect(() => {
    // Signing out already navigated home before the hashchange event.
    if (ready && !user && location.hash !== "#/")
      location.hash = "#/login?next=" + encodeURIComponent(location.hash.split("?")[0]);
  }, [ready, user]);
  return ready && user ? (
    children
  ) : (
    <div className="wrap py-12">
      <Skeleton n={1} />
    </div>
  );
}

export function RequireAdmin({ children }) {
  const { user } = useAuth();
  return (
    <RequireLogin>
      {user?.role === "admin" ? (
        children
      ) : (
        <div className="mx-auto max-w-md px-4 py-16 text-center">
          <h1 className="text-2xl font-bold text-primary">Admins only</h1>
          <p className="mt-2 text-text-muted">Your account does not have access to this page.</p>
          <a href="#/" className="btn mt-5">
            Back to home
          </a>
        </div>
      )}
    </RequireLogin>
  );
}

// The blank placeholder lets the CSS tell an empty box from a filled one.
function Field({ label, children, ...input }) {
  const id = useId();
  return (
    <div className={"auth-field " + (children ? "with-eye" : "")}>
      <input id={id} placeholder=" " {...input} />
      <label htmlFor={id}>{label}</label>
      {children}
    </div>
  );
}

// The three pictures in classics.webp; x is where each one sits in the file.
const SHELF = [
  { x: "0.1%", title: "ፍቅር እስከ መቃብር", author: "ሐዲስ ዓለማየሁ" },
  { x: "50%", title: "ኦሮማይ", author: "በዓሉ ግርማ" },
  { x: "99.9%", title: "The Alchemist", author: "Paulo Coelho" },
];

export function AuthPage({ mode, toast }) {
  const reg = mode === "register";
  const { user, login, register } = useAuth();
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "", confirmPassword: "" }),
    [show, setShow] = useState(false),
    [pick, setPick] = useState(1),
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
  const book = SHELF[pick];
  const turn = (step) => setPick((pick + step + SHELF.length) % SHELF.length);
  return (
    // always light, whichever theme the rest of the site uses
    <div className="auth-page" data-theme="clean">
      {/* the picture's outline: rounded corners and a slanted right edge */}
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <clipPath id="auth-slant" clipPathUnits="objectBoundingBox">
          <path
            transform="scale(0.0019342 0.0014663)"
            d="M36 0H479Q517 0 514.8 40L482.2 642Q480 682 442 682H36A36 36 0 0 1 0 646V36A36 36 0 0 1 36 0Z"
          />
        </clipPath>
      </svg>
      <section className="auth-picture" aria-label="Books on our shelf">
        <div className="auth-art" aria-hidden="true">
          {SHELF.map((b, i) => (
            <i key={b.x} className={i === pick ? "on" : ""} style={{ "--x": b.x }} />
          ))}
        </div>
        <div className="auth-shelf">
          On our shelf
          <a href="#/books">Browse books</a>
        </div>
        <div className="auth-book">
          <p aria-live="polite">
            <strong>{book.title}</strong>
            {book.author}
          </p>
          <div className="auth-arrows">
            <button type="button" onClick={() => turn(-1)} aria-label="Previous book">
              <ArrowLeft size={18} />
            </button>
            <button type="button" onClick={() => turn(1)} aria-label="Next book">
              <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </section>
      <div className="auth-side">
        <div className="auth-top">
          <Wordmark />
          <a href="#/" className="auth-home">
            <ArrowLeft size={15} aria-hidden="true" /> Home
          </a>
        </div>
        <div className="auth-main">
          <h1>{reg ? "Join us" : "Hi Reader"}</h1>
          <p>{reg ? `Create your ${BRAND} account` : `Welcome to ${BRAND}`}</p>
          <form onSubmit={submit} className="auth-form">
            {reg && (
              <Field label="Full name" required autoComplete="name" value={f.name} onChange={set("name")} />
            )}
            <Field
              label="Email"
              type="email"
              required
              autoComplete="email"
              value={f.email}
              onChange={set("email")}
            />
            {reg && (
              <Field
                label="Phone (optional)"
                type="tel"
                autoComplete="tel"
                value={f.phone}
                onChange={set("phone")}
              />
            )}
            <Field
              label={reg ? "Password (8+ characters)" : "Password"}
              type={show ? "text" : "password"}
              required
              minLength={reg ? 8 : undefined}
              autoComplete={reg ? "new-password" : "current-password"}
              value={f.password}
              onChange={set("password")}
            >
              <button
                type="button"
                className="auth-eye"
                onClick={() => setShow(!show)}
                aria-label={show ? "Hide password" : "Show password"}
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </Field>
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
            {err && <ErrorBox msg={err} />}
            <button className="auth-submit" disabled={busy}>
              {busy ? "Please wait…" : reg ? "Create account" : "Sign in"}
            </button>
          </form>
          <p className="auth-switch">
            {reg ? "Already have an account? " : "Don't have an account? "}
            <a
              href={
                (reg ? "#/login" : "#/register") +
                (location.hash.includes("?") ? "?" + location.hash.split("?")[1] : "")
              }
            >
              {reg ? "Sign in" : "Sign up"}
            </a>
          </p>
        </div>
        <div className="auth-social">
          {chatLinks.map(([name, href, Icon]) => (
            <a
              key={name}
              href={href || "#/contact"}
              target={href ? "_blank" : undefined}
              rel="noreferrer"
              aria-label={"Chat with us on " + name}
            >
              <Icon size={21} aria-hidden="true" />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

const STATUS_HELP = {
  pending: "Waiting for the owner to approve your reservation.",
  confirmed: "Approved. We will deliver the book to your dorm.",
  active: "You have rented this book. Please return it by the end date.",
  returned: "The rental has been completed.",
  cancelled: "This reservation was cancelled.",
};
export function Account() {
  const { user } = useAuth();
  const [rows, setRows] = useState(),
    [err, setErr] = useState("");
  useEffect(() => {
    api("/bookings/mine")
      .then(setRows)
      .catch((e) => setErr(e.message));
  }, []);
  return (
    <div className="page-shell max-w-4xl">
      <h1 className="page-title">My bookings</h1>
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
            <div key={k.id} className="panel grid items-center gap-5 sm:grid-cols-2 sm:p-6">
              <div>
                <h2 className="mb-1 text-xl hover:text-accent">
                  <a href={"#/books/" + k.book_id}>{k.title}</a>
                </h2>
                <p className="text-sm text-text-muted">
                  Rental: {k.start_date} → {k.end_date}
                </p>
                <p className="text-sm font-medium text-primary">{etb(k.total_price)} total</p>
                <p className="mt-2 font-mono text-sm text-text-muted">{k.booking_reference}</p>
              </div>
              <div className="max-w-xs">
                <span className={`status ${k.status}`}>{k.status}</span>
                <p className="mt-2 text-sm text-text-muted">
                  {STATUS_HELP[k.status] || "Check with the owner for an update."}
                </p>
              </div>
              <div className="empty:hidden sm:col-span-2">
                <EditOrder k={k} onSaved={(u) => setRows((all) => all.map((r) => (r.id === u.id ? { ...r, ...u } : r)))} />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
