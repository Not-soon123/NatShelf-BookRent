import { flushSync } from "react-dom";
import { FaTelegram, FaWhatsapp } from "react-icons/fa";
import { useState, useEffect, useRef } from "react";
import { BookOpen, Moon, Sun, ShieldCheck, Menu, X, MessageCircle, ChevronDown, ArrowUpRight } from "lucide-react";
import { useAuth } from "./auth";
import { BRAND } from "./api";
import useLockScroll from "./useLockScroll";
export { default as Cover } from "./Cover";
export const Badge = ({ book }) => {
  const a = book.available_copies,
    t = book.total_copies;
  const [txt, c] =
    t === 0
      ? ["Unavailable", "bg-background text-text-muted"]
      : a <= 0
        ? ["Currently rented", "bg-danger/10 text-danger"]
        : a < t
          ? ["Partially available", "bg-warning/10 text-warning"]
          : ["Available", "bg-success/10 text-success"];
  return (
    <span className={`rounded-lg px-2.5 py-0.5 text-xs font-semibold ${c}`}>
      {txt} · {Math.max(a, 0)}/{t}
    </span>
  );
};
export const Condition = ({ c }) => {
  const n = { New: 4, Good: 3, Fair: 2, Worn: 1 }[c] || 3;
  return (
    <span className="inline-flex items-center gap-1 text-xs text-text-muted">
      {[1, 2, 3, 4].map((i) => (
        <i key={i} className={`h-1.5 w-4 rounded ${i <= n ? "bg-primary" : "bg-background"}`} />
      ))}
      {c}
    </span>
  );
};
export const Skeleton = ({ n = 6 }) => (
  <div className="grid gap-7 grid-cols-[repeat(auto-fill,minmax(min(240px,100%),1fr))]">
    {Array.from({ length: n }, (_, i) => (
      <div key={i} className="h-[30rem] animate-pulse rounded-lg bg-border/70" />
    ))}
  </div>
);
export const Empty = ({ text, children }) => (
  <div className="panel px-6 py-16 text-center">
    <BookOpen className="mx-auto mb-3 text-text-muted" size={44} />
    <p className="font-display text-xl text-text">{text}</p>
    {children}
  </div>
);
export const ErrorBox = ({ msg }) => (
  <div
    role="alert"
    className="rounded border-l-4 border-danger bg-danger/10 p-4 text-sm font-medium text-danger"
  >
    {msg}
  </div>
);
export function Toasts({ items }) {
  return (
    <div
      className="pointer-events-none fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-max max-w-[92%] space-y-2"
      role="status"
      aria-live="polite"
    >
      {items.slice(-2).map((t) => (
        <div
          key={t.id}
          className={`animate-toast rounded-xl px-4 py-3 text-sm font-medium text-on-primary shadow-pop ${t.err ? "bg-danger" : "bg-primary"}`}
        >
          {t.msg}
        </div>
      ))}
    </div>
  );
}

const LINKS = [
  ["#/", "Home"],
  ["#/books", "Browse Books"],
  ["#/how", "How It Works"],
  ["#/contact", "Contact"],
  ["#/lookup", "Find Booking"],
];

function useTheme() {
  const [dark, setDark] = useState(document.documentElement.dataset.theme === "dark");
  const toggle = () => {
    const theme = dark ? "clean" : "dark";
    const apply = () => {
      document.documentElement.dataset.theme = theme;
      try {
        localStorage.setItem("natshelf_theme", theme);
      } catch {}
      flushSync(() => setDark(!dark));
    };
    // cross-fade the whole page where the browser supports it
    if (document.startViewTransition) document.startViewTransition(apply);
    else apply();
  };
  return { dark, toggle };
}

const ThemeToggle = ({ dark, toggle, className = "" }) => (
  <button
    type="button"
    className={"nav-pill round " + className}
    onClick={toggle}
    aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
  >
    {dark ? <Sun size={20} /> : <Moon size={20} />}
  </button>
);

// The slope that joins the top strip to the tab. The right side is a mirror image.
const TabCurve = ({ side }) => (
  <svg className={"nav-curve " + side} viewBox="0 0 64 72" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 0V6C36 6 28 72 64 72V0Z" />
  </svg>
);

export const BookCare = () => (
  <aside className="rounded-xl border border-accent/30 bg-accent/10 p-4 text-sm">
    <p className="flex items-center gap-2 font-semibold">
      <ShieldCheck size={18} className="text-accent" /> Please protect the book while reading
    </p>
    <ul className="mt-2 list-disc space-y-1 pl-5 text-text-muted">
      <li>Keep it away from water, food and drinks.</li>
      <li>Use a bookmark instead of folding pages.</li>
      <li>Don't write, highlight or tear pages.</li>
      <li>Carry it in a bag or cover, and return it in the condition you got it.</li>
    </ul>
  </aside>
);

export function Navbar({ path, locked }) {
  const { user, logout } = useAuth();
  const theme = useTheme();
  const [open, setOpen] = useState(false),
    [menu, setMenu] = useState(false),
    [scrolled, setScrolled] = useState(false);
  const box = useRef(null);
  const active = path.startsWith("#/books") ? "#/books" : LINKS.find(([h]) => h === path)?.[0];

  useEffect(() => {
    const f = () => setScrolled(scrollY > 8);
    f();
    addEventListener("scroll", f, { passive: true });
    return () => removeEventListener("scroll", f);
  }, []);
  useEffect(() => {
    setOpen(false);
    setMenu(false);
  }, [path]);
  useEffect(() => {
    if (!menu) return;
    const f = (e) => !box.current?.contains(e.target) && setMenu(false);
    document.addEventListener("pointerdown", f);
    return () => document.removeEventListener("pointerdown", f);
  }, [menu]);
  useLockScroll(open);
  const lockedRef = useRef(locked);
  lockedRef.current = locked;
  useEffect(() => {
    if (locked) {
      setOpen(false);
      setMenu(false);
    }
  }, [locked]);
  // phones: swipe left opens the menu, swipe right closes it
  useEffect(() => {
    let from = null;
    const start = (e) => {
      const skip = e.target.closest("input, select, textarea, table, .framer, .book-row, .categories, .chat-widget");
      from = skip ? null : { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const end = (e) => {
      if (
        !from ||
        innerWidth >= 1024 ||
        lockedRef.current ||
        document.querySelector("dialog[open]:not(.drawer)")
      )
        return;
      const dx = e.changedTouches[0].clientX - from.x;
      const dy = e.changedTouches[0].clientY - from.y;
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) setOpen(dx < 0);
    };
    addEventListener("touchstart", start, { passive: true });
    addEventListener("touchend", end, { passive: true });
    return () => {
      removeEventListener("touchstart", start);
      removeEventListener("touchend", end);
    };
  }, []);
  const drawer = useRef(null);
  useEffect(() => {
    if (!open) return;
    const dialog = drawer.current;
    dialog.showModal();
    const wide = matchMedia("(min-width: 1024px)");
    const close = () => setOpen(false);
    wide.addEventListener("change", close);
    return () => {
      wide.removeEventListener("change", close);
      dialog.close();
    };
  }, [open]);

  const initial = (user?.name || "?").trim()[0].toUpperCase();
  const signOut = () => {
    setOpen(false);
    setMenu(false);
    logout();
    location.hash = "#/";
  };
  const account = user && (
    <>
      <p className="truncate px-3 py-2 text-sm text-text-muted">{user.email}</p>
      <a href="#/account" className="block rounded-lg px-3 py-2.5 hover:bg-background">
        My bookings
      </a>
      {user.role === "admin" && (
        <a href="#/admin" className="block rounded-lg px-3 py-2.5 hover:bg-background">
          Admin dashboard
        </a>
      )}
      <button
        onClick={signOut}
        className="w-full rounded-lg px-3 py-2.5 text-left text-danger hover:bg-danger/10"
      >
        Sign out
      </button>
    </>
  );
  const links = LINKS.map(([h, t]) => (
    <a key={h} href={h} aria-current={active === h ? "page" : undefined}>
      {t}
    </a>
  ));

  return (
    <>
      <header className={"site-nav " + (scrolled ? "scrolled" : "")}>
        <div className="nav-row">
          <div className="nav-side">
            {!locked && (
              <span className="nav-pill hidden lg:inline-flex">
                <Wordmark />
              </span>
            )}
            <ThemeToggle {...theme} className={locked ? "" : "lg:hidden"} />
          </div>
          <div className="nav-tab">
            <TabCurve side="left" />
            {locked ? (
              <span className="wordmark locked">
                <img src="/logo.svg" alt={BRAND} />
                <span aria-hidden="true">{BRAND}</span>
              </span>
            ) : (
              <>
                <span className="contents lg:hidden">
                  <Wordmark />
                </span>
                <nav className="main-nav hidden items-center lg:flex" aria-label="Main">
                  {links}
                </nav>
              </>
            )}
            <TabCurve side="right" />
          </div>
          <div className="nav-side end">
            {locked ? (
              <a className="nav-pill" href="#/books" aria-label="Cancel booking">
                Cancel<span className="hidden sm:inline">booking</span>
              </a>
            ) : user ? (
              <div
                ref={box}
                className="relative hidden lg:block"
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setMenu(false);
                    box.current.querySelector("button").focus();
                  }
                }}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget)) setMenu(false);
                }}
              >
                <button
                  onClick={() => setMenu(!menu)}
                  aria-expanded={menu}
                  className="nav-pill !pl-2"
                >
                  <span
                    aria-hidden="true"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-on-primary"
                  >
                    {initial}
                  </span>
                  <span className="max-w-[8rem] truncate">{user.name.split(" ")[0]}</span>
                  <ChevronDown size={16} />
                </button>
                {menu && (
                  <div
                    onClick={() => setMenu(false)}
                    className="pop-in absolute right-0 top-full mt-2 w-60 rounded-xl border border-border bg-surface p-2 text-sm font-semibold shadow-pop"
                  >
                    {account}
                  </div>
                )}
              </div>
            ) : (
              <>
                <a href="#/login" className="nav-pill hidden sm:inline-flex">
                  Sign in
                </a>
                <a href="#/register" className="nav-pill solid hidden lg:inline-flex">
                  Create account
                  <ArrowUpRight size={18} aria-hidden="true" />
                </a>
              </>
            )}
            {!locked && <ThemeToggle {...theme} className="hidden lg:inline-flex" />}
            <div className="nav-pill group lg:contents">
              <WhatsApp />
              <button
                className="rounded-full p-2.5 hover:text-accent lg:hidden"
                hidden={locked}
                onClick={() => setOpen(true)}
                aria-label="Open menu"
                aria-expanded={open}
              >
                <Menu size={22} />
              </button>
            </div>
          </div>
        </div>
      </header>
      <dialog
        ref={drawer}
        aria-label="Navigation"
        onCancel={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget || e.target.closest("a")) setOpen(false);
        }}
        className="drawer mb-auto ml-auto mr-2 mt-2 h-fit max-h-[calc(100dvh-1rem)] w-[min(60vw,220px)] flex-col overflow-y-auto rounded-2xl border border-border bg-surface text-text shadow-pop"
      >
        <div className="min-w-0 flex-1 p-3">
          <div className="flex justify-end">
            <button
              className="rounded-lg p-2 hover:bg-background"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
            >
              <X size={20} />
            </button>
          </div>
          <nav
            aria-label="Mobile"
            className="mb-3 grid gap-0.5 border-b border-border pb-3 text-sm font-medium [&>a]:rounded-lg [&>a]:px-3 [&>a]:py-2.5 [&>a[aria-current]]:bg-accent/10 [&>a[aria-current]]:text-accent"
          >
            {links}
          </nav>
          <div className="grid min-w-0 grid-cols-1 gap-2 text-sm font-medium">
            {account || (
              <>
                <a href="#/register" className="btn">
                  Create account
                </a>
                <a href="#/login" className="btn2">
                  Sign in
                </a>
              </>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}

export const Wordmark = ({ light = false }) => (
  <a href="#/" className={"wordmark " + (light ? "text-on-banner" : "")}>
    <img src="/logo.svg" alt="" className={light ? "brightness-0 invert" : ""} />
    {BRAND}
  </a>
);

// Set these in frontend/.env. A local number (09… or 07…) gets Ethiopia's +251 code.
const phone = (import.meta.env.VITE_WHATSAPP || "").replace(/\D/g, "").replace(/^0/, "251");
const telegram = (import.meta.env.VITE_TELEGRAM || "")
  .trim()
  .replace(/^(https?:\/\/)?t\.me\/|^@/, "");
export const chatLinks = [
  ["WhatsApp", phone ? "https://wa.me/" + phone : null, FaWhatsapp],
  ["Telegram", telegram ? "https://t.me/" + telegram : null, FaTelegram],
];

export const WhatsApp = () => {
  const [open, setOpen] = useState(false);
  const SIZE = 50,
    GAP = 18;
  const clamp = (x, y) => ({
    x: Math.max(GAP, Math.min(x, document.documentElement.clientWidth - SIZE - GAP)),
    y: Math.max(GAP, Math.min(y, window.innerHeight - SIZE - GAP)),
  });
  const [pos, setPos] = useState(() => {
    try {
      const p = JSON.parse(localStorage.getItem("natshelf_chat_pos"));
      if (p) return clamp(p.x, p.y);
    } catch {}
    return null;
  });
  const drag = useRef(null);
  const moved = useRef(false);
  useEffect(() => {
    const fit = () => {
      setPos((p) => p && clamp(p.x, p.y));
      setOpen(false);
    };
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);
  const down = (e) => {
    moved.current = false;
    const { x, y } = e.currentTarget.getBoundingClientRect();
    drag.current = { px: e.clientX, py: e.clientY, x, y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.px,
      dy = e.clientY - d.py;
    if (!moved.current && Math.hypot(dx, dy) < 6) return;
    moved.current = true;
    setOpen(false);
    setPos(clamp(d.x + dx, d.y + dy));
  };
  const up = () => {
    drag.current = null;
    if (!moved.current) return;
    try {
      localStorage.setItem("natshelf_chat_pos", JSON.stringify(pos));
    } catch {}
  };
  const box = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const outside = (e) => {
      if (!box.current?.contains(e.target)) close();
    };
    const key = (e) => e.key === "Escape" && close();
    const events = [
      ["pointerdown", outside],
      ["focusin", outside],
      ["keydown", key],
      ["scroll", close],
      ["hashchange", close],
    ];
    events.forEach(([n, f]) => window.addEventListener(n, f, true));
    return () => events.forEach(([n, f]) => window.removeEventListener(n, f, true));
  }, [open]);
  const below = pos ? pos.y < 140 : innerWidth < 1024;
  const right = !pos || pos.x + SIZE / 2 > document.documentElement.clientWidth / 2;
  return (
    <div
      ref={box}
      className={pos ? "chat-widget fixed z-30 h-[50px] w-[50px]" : "chat-widget docked"}
      style={pos ? { left: pos.x, top: pos.y } : undefined}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-label={open ? "Close chat options" : "Chat with us (drag to move)"}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClick={() => {
          if (!moved.current) setOpen(!open);
          moved.current = false;
        }}
        className="flex h-full w-full cursor-grab touch-none select-none items-center justify-center rounded-full border border-surface/60 bg-primary text-on-primary shadow-pop transition-colors hover:bg-primary-hover active:cursor-grabbing"
      >
        <span className="relative block h-6 w-6" aria-hidden="true">
          <MessageCircle
            size={24}
            className={`absolute inset-0 transition-all duration-300 ease-out ${open ? "rotate-90 scale-50 opacity-0" : ""}`}
          />
          <X
            size={24}
            className={`absolute inset-0 transition-all duration-300 ease-out ${open ? "" : "-rotate-90 scale-50 opacity-0"}`}
          />
        </span>
      </button>
      <div
        className={`absolute flex w-44 flex-col gap-2 transition-all duration-300 ease-out ${below ? "top-full mt-2" : "bottom-full mb-2"} ${right ? "right-0" : "left-0"} ${open ? "visible translate-y-0 scale-100 opacity-100" : `invisible scale-95 opacity-0 ${below ? "-translate-y-3" : "translate-y-3"}`}`}
      >
        {chatLinks.map(([name, href, Icon]) => (
          <a
            key={name}
            href={href || "#/contact"}
            target={href ? "_blank" : undefined}
            rel="noreferrer"
            onClick={() => setOpen(false)}
            className="flex min-h-[44px] items-center gap-3 rounded-lg border border-border bg-surface px-4 text-sm font-semibold text-text shadow-pop transition hover:border-primary"
          >
            <Icon size={22} className="text-primary" aria-hidden="true" />
            {name}
          </a>
        ))}
      </div>
    </div>
  );
};
