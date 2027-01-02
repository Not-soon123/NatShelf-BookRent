import BookWall from "./BookWall";
import EditOrder from "./EditOrder";
import Celebrate from "./Celebrate";
import { useState, useEffect, useMemo, useRef } from "react";
import {
  Search,
  LayoutGrid,
  List,
 
  ArrowRight,
  CalendarDays,
  Truck,
  X,
  Feather,
  Landmark,
  Sprout,
  Brain,
  ArrowUpRight,
  ArrowLeft,
  ZoomIn,
  TicketCheck,
} from "lucide-react";
import { api, BRAND, etb, todayStr, addDays, daysBetween } from "./api";
import { Cover, BookCare, Badge, Condition, Skeleton, Empty, ErrorBox, Wordmark, chatLinks } from "./ui";
import { CATEGORIES, LANGUAGES } from "./data";
import { motion, AnimatePresence } from "motion/react";
import useLockScroll from "./useLockScroll";
import Shelf from "./Shelf";
import SearchBox from "./SearchBox";
import { Reveal } from "./motion";
import { useAuth } from "./auth";

const isDateString = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

function useFetch(path) {
  const [s, set] = useState({ loading: true });
  useEffect(() => {
    let on = true;
    set((prev) => ({ ...prev, loading: true }));
    api(path)
      .then((d) => on && set({ data: d }))
      .catch((e) => on && set({ error: e.message }));
    return () => {
      on = false;
    };
  }, [path]);
  return s;
}

const bookStatus = (b) => {
  if (b.total_copies === 0) return ["Unavailable", "text-text-muted"];
  if (b.available_copies <= 0) return ["Currently rented", "text-danger"];
  const count = `${b.available_copies}/${b.total_copies}`;
  if (b.available_copies < b.total_copies) return [`Partially available (${count})`, "text-warning"];
  return [`Available (${count})`, "text-success"];
};

export const BookCard = ({ b, list, onOpen }) => {
  const [status, color] = bookStatus(b);
  return (
    <a
      href={`#/books/${b.id}`}
      draggable="false"
      aria-haspopup="dialog"
      onClick={(e) => {
        if (!onOpen || e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        onOpen();
      }}
      className={"book-card group " + (list ? "book-list" : "")}
    >
      <div className="book-art" data-tone={b.id % 7}>
        <Cover book={b} />
      </div>
      <div className="book-info">
        <h3 className="line-clamp-2 text-lg leading-snug group-hover:text-accent sm:text-xl">{b.title}</h3>
        <p className="mt-0.5 truncate text-sm text-text-muted sm:text-[.95rem]">{b.author}</p>
        <p className="mt-1 text-xs font-medium text-text-muted">
          {[b.subject, b.course_code].filter(Boolean).join(" · ")}
        </p>
        <div className="mt-auto pt-3">
          <p className={"flex items-center gap-1.5 text-xs font-semibold " + color}>
            <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" />
            {status}
          </p>
          <div className="mt-1 flex items-center justify-between">
            <p className="text-sm text-text-muted">
              <b className="text-base text-primary">{etb(b.daily_price)}</b> / day
            </p>
            <ArrowRight
              size={18}
              className="shrink-0 text-accent transition-transform group-hover:translate-x-0.5"
              aria-label="View details"
            />
          </div>
        </div>
      </div>
    </a>
  );
};

const CATEGORY_TEXT = {
  Fiction: "Amharic classics and stories from around the world.",
  "Non-fiction": "History, biography and big ideas.",
  "Self-improvement": "Habits, focus and practical ways to grow.",
  Psychology: "How we think, feel and make decisions.",
};

function Categories({ current, select, allLabel = "All books", subjects = CATEGORIES }) {
  return (
    <div className="categories" role="group" aria-label="Category">
      {["", ...subjects].map((c) => (
        <button key={c} type="button" aria-pressed={current === c} onClick={() => select(c)}>
          {c || allLabel}
        </button>
      ))}
    </div>
  );
}

export function Home() {
  const [picked, setPicked] = useState(null);
  const [cat, setCat] = useState("");
  const { data, loading, error } = useFetch("/books");
  const visible = data?.filter((b) => !cat || b.subject === cat);
  return (
    <>
      <header className="reading-hero">
        <BookWall books={data || []} onPick={setPicked} />
        <div className="wrap relative">
          <div className="hero-copy">
            <h1>
              Your next read,
              <br />
              <em>delivered.</em>
            </h1>
            <p className="hero-description">
              Rent Amharic and English books and get them delivered straight to your dorm.
            </p>
            <a href="#/books" className="hero-cta">
              Browse books <ArrowRight size={20} aria-hidden="true" />
            </a>
          </div>
        </div>
      </header>

      <section className="wrap shelf-section" id="shelf" aria-labelledby="shelf-title">
        <div className="shelf-head">
          <h2 className="section-heading" id="shelf-title">
            Explore the shelf
          </h2>
          <Categories current={cat} select={setCat} />
          <a href={"#/books" + (cat ? "?subject=" + encodeURIComponent(cat) : "")} className="text-link">
            {cat ? "View category" : "View all books"} <ArrowRight size={18} />
          </a>
        </div>
        {loading ? (
          <Skeleton n={5} />
        ) : error ? (
          <ErrorBox msg={error} />
        ) : visible.length === 0 ? (
          <Empty text={cat ? "No " + cat + " books yet." : "No books yet."} />
        ) : (
          <div className="category-in" key={cat}>
          <Shelf label={cat || "All books"}>
            {visible.map((b) => (
              <BookCard key={b.id} b={b} onOpen={() => setPicked(b)} />
            ))}
          </Shelf>
          </div>
        )}
      </section>

      <section className="category-band">
        <div className="wrap py-10 md:py-14">
          <h2 className="section-heading mb-7">Browse by category</h2>
          <div className="category-box">
            {CATEGORIES.map((c, i) => {
              const Icon = [Feather, Landmark, Sprout, Brain][i];
              return (
                <Reveal key={c} delay={i * 0.05}>
                  <a
                    href={`#/books?subject=${encodeURIComponent(c)}`}
                    onClick={(e) => {
                      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
                      e.preventDefault();
                      setCat(c);
                      document.getElementById("shelf").scrollIntoView({ block: "start" });
                    }}
                    className={`category-card group`}
                  >
                    <div className="mb-5 flex items-center justify-between">
                      <span className="category-icon">
                        <Icon size={26} strokeWidth={1.8} />
                      </span>
                      <ArrowUpRight
                        size={19}
                        className="transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                      />
                    </div>
                    <h3 className="text-xl">{c}</h3>
                    <p className="mt-1 text-sm text-text-muted">{CATEGORY_TEXT[c]}</p>
                  </a>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {!!data?.length && (
        <section className="wrap shelf-section recent">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <h2 className="section-heading">Recently added</h2>
            <a href="#/books" className="text-link">
              View all books <ArrowRight size={18} />
            </a>
          </div>
          <Shelf label="Recently added books">
            {data.slice(0, 10).map((b) => (
              <BookCard key={b.id} b={b} list onOpen={() => setPicked(b)} />
            ))}
          </Shelf>
        </section>
      )}

      <div className="wrap mb-14 flex flex-wrap items-center justify-between gap-6 rounded-2xl bg-gradient-end p-6 sm:p-10">
        <div>
          <h2 className="section-heading">A library for your dorm</h2>
          <p className="mt-2 max-w-xl text-text-muted">
            Pick your dates and reserve a book online. Return it when you’re done and choose another.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-5">
          <a href="#/how" className="text-link">
            How it works
          </a>
          <a href="#/books" className="btn">
            Browse books <ArrowRight size={17} />
          </a>
        </div>
      </div>
      <AnimatePresence>
        {picked && <BookPopup key={picked.id} b={picked} onClose={() => setPicked(null)} />}
      </AnimatePresence>
    </>
  );
}

export const How = () => (
  <section id="how" className="page-shell">
    <h1 className="page-title">How renting works</h1>
    <p className="mt-3 text-text-muted">
      Rent a book at ASTU for as many days as you need. No online payment is required.
    </p>
    <ol className="category-box boxes-3 my-9">
      {[
        [
          Search,
          "Find a book",
          "Search by title or author. Open a book to see its condition, daily price and available copies.",
        ],
        [
          CalendarDays,
          "Choose your dates",
          "Sign in, select a start and return date, then enter your dorm details. You only pay for the days before the return date.",
        ],
        [
          Truck,
          "Get your delivery",
          "Once the owner approves your request, your book will be delivered to your dorm. We’ll collect it from your dorm on the return date you selected.",
        ],
      ].map(([Icon, title, text], i) => (
        <li key={title}>
          <Reveal delay={i * 0.08} className="category-card">
            <div className="flex justify-between">
              <span className="category-icon mb-5">
                <Icon />
              </span>
              <span className="font-display text-3xl font-semibold italic text-accent">0{i + 1}</span>
            </div>
            <h2 className="text-2xl">{title}</h2>
            <p className="mt-3 text-[.95rem] text-text-muted">{text}</p>
          </Reveal>
        </li>
      ))}
    </ol>
    <div className="mb-9">
      <BookCare />
    </div>
    <div className="flex flex-wrap items-center gap-5">
      <a className="btn" href="#/books">
        Browse books <ArrowRight size={17} />
      </a>
      <a className="text-link" href="#/lookup">
        Find a booking
      </a>
    </div>
  </section>
);

export const Contact = () => (
  <section className="page-shell max-w-3xl">
    <h1 className="page-title">Contact NatShelf</h1>
    <p className="mt-3 text-text-muted">
      Have a question about a book or dorm delivery at ASTU? For help with a reservation, keep your booking
      reference handy.
    </p>
    <div className="category-box boxes-2 my-8">
      {chatLinks.map(([name, href, Icon]) => {
        const Box = href ? "a" : "div";
        return (
          <div key={name}>
            <Box className="category-card" {...(href && { href, rel: "noreferrer", target: "_blank" })}>
              <span className="category-icon mb-5">
                <Icon size={26} />
              </span>
              <h2 className="mb-2 text-2xl">{name}</h2>
              {href ? (
                <span className="text-link">
                  Start a chat <ArrowUpRight size={17} />
                </span>
              ) : (
                <p className="text-sm text-text-muted">Chat is currently unavailable.</p>
              )}
            </Box>
          </div>
        );
      })}
    </div>
    <div className="flex flex-wrap items-center gap-5">
      <a href="#/lookup" className="btn">
        Find my booking
      </a>
      <a href="#/how" className="text-link">
        How renting works <ArrowRight size={17} />
      </a>
    </div>
  </section>
);
const FOOTER_LINKS = [
  ["Categories", CATEGORIES.map((c) => [`#/books?subject=${encodeURIComponent(c)}`, c])],
  [
    "Renting",
    [
      ["#/books", "Browse books"],
      ["#/how", "How it works"],
      ["#/lookup", "Find booking"],
    ],
  ],
];
export function Footer() {
  const { user } = useAuth();
  const accountLinks = user
    ? [["#/account", "My bookings"], ...(user.role === "admin" ? [["#/admin", "Admin dashboard"]] : [])]
    : [
        ["#/login", "Sign in"],
        ["#/register", "Create account"],
        ["#/account", "My bookings"],
      ];
  return (
    <footer className="bg-banner-deep pb-24 pt-12 text-sm text-on-banner/80">
      <div className="wrap grid grid-cols-2 gap-8 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div className="col-span-2 md:col-span-1">
          <Wordmark light />
          <p className="mt-3 max-w-xs">Amharic and English books for rent at ASTU.</p>
          <p className="mt-3 max-w-xs">Dorm delivery, daily prices in ETB and no online payment.</p>
        </div>
        {[...FOOTER_LINKS, ["Your account", accountLinks]].map(([title, links]) => (
          <nav key={title} aria-label={title}>
            <h2 className="mb-3 font-sans text-sm font-semibold tracking-normal text-on-banner">{title}</h2>
            {links.map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="block py-1.5 transition-colors hover:text-on-banner hover:underline"
              >
                {label}
              </a>
            ))}
          </nav>
        ))}
      </div>
      <p className="wrap mt-10 border-t border-on-banner/20 pt-5">
        © {new Date().getFullYear()} {BRAND}.{" "}
        <a href="#/contact" className="ml-3 underline underline-offset-4">
          Contact us
        </a>
      </p>
    </footer>
  );
}

function BookPopup({ b, onClose }) {
  const ref = useRef(null);
  useLockScroll(true);
  useEffect(() => {
    const preview = ref.current;
    preview.showModal();
    return () => preview.close();
  }, []);
  const [status, color] = bookStatus(b);
  return (
    <motion.dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-labelledby="preview-title"
      initial={{ opacity: 0, scale: 0.93 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.1 } }}
      transition={{ duration: 0.16, ease: [0.2, 0.8, 0.2, 1] }}
      className="preview m-auto max-h-[92dvh] w-[min(94vw,42rem)] overflow-y-auto rounded-2xl bg-surface p-0 text-text shadow-pop"
    >
      <div className="relative grid sm:grid-cols-[15rem_1fr]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-surface shadow-pop"
        >
          <X size={20} />
        </button>
        <div className="flex items-center justify-center details-art p-6">
          <Cover book={b} className="w-32 sm:w-full" />
        </div>
        <div className="flex min-w-0 flex-col gap-3 p-6 sm:pt-14">
          <p className={`text-sm font-semibold ${color}`}>{status}</p>
          <h2 id="preview-title" className="text-3xl text-primary">
            {b.title}
          </h2>
          <p className="text-text-muted">{b.author}</p>
          <p className="text-sm font-semibold text-accent">
            {[b.subject, b.course_code].filter(Boolean).join(" · ")}
          </p>
          <p className="line-clamp-5 text-sm">{b.description}</p>
          <p className="mt-auto border-t border-border pt-3 text-2xl font-bold text-primary">
            {etb(b.daily_price)} <span className="text-sm font-normal text-text-muted">per day</span>
          </p>
          <a href={`#/books/${b.id}`} className="btn w-full">
            Choose rental dates <ArrowRight size={18} />
          </a>
        </div>
      </div>
    </motion.dialog>
  );
}

export function Catalog() {
  const [picked, setPicked] = useState(null);
  const { data, loading, error } = useFetch("/books");
  const init = new URLSearchParams(location.hash.split("?")[1] || "");
  const [q, setQ] = useState(init.get("q") || ""),
    [subj, setSubj] = useState(init.get("subject") || ""),
    [lang, setLang] = useState(""),
    [avail, setAvail] = useState(false),
    [list, setList] = useState(false);
  const subjects = useMemo(() => [...new Set((data || []).map((b) => b.subject))], [data]);
  const rows = useMemo(() => {
    if (!data) return [];
    const t = q.trim().toLowerCase();
    return data
      .filter(
        (b) =>
          (!t ||
            [b.title, b.author, b.course_code, b.subject, b.description].some((x) =>
              (x || "").toLowerCase().includes(t),
            )) &&
          (!subj || b.subject === subj) &&
          (!lang || b.course_code === lang) &&
          (!avail || b.available_copies > 0),
      )
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  }, [data, q, subj, lang, avail]);
  const reset = () => {
    setQ("");
    setSubj("");
    setLang("");
    setAvail(false);
  };
  return (
    <section className="page-shell">
      <h1 className="page-title">Browse books</h1>
      <div className="mt-6 grid gap-3 sm:grid-cols-[1fr_auto] lg:grid-cols-[1fr_auto_auto]">
        <SearchBox books={data} onPick={setPicked} value={q} onChange={setQ} className="min-w-0" />
        <select
          className="input sm:w-48"
          aria-label="Language"
          value={lang}
          onChange={(e) => setLang(e.target.value)}
        >
          <option value="">All languages</option>
          {LANGUAGES.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
        <div className="flex rounded-full border border-border bg-surface p-1 sm:col-span-2 sm:justify-self-start lg:col-auto">
          {[
            [false, "All books", data?.length],
            [true, "Available now", data?.filter((b) => b.available_copies > 0).length],
          ].map(([value, label, count]) => (
            <button
              key={label}
              onClick={() => setAvail(value)}
              aria-pressed={avail === value}
              className={
                "flex-1 whitespace-nowrap rounded-full px-2 py-2 text-sm font-semibold transition-colors sm:px-4 " +
                (avail === value ? "bg-primary text-on-primary" : "text-text-muted hover:text-primary")
              }
            >
              {label} ({count ?? 0})
            </button>
          ))}
        </div>
      </div>
      <div className="mt-5 border-b border-border pb-5">
        <Categories
          allLabel="All categories"
          current={subj}
          select={setSubj}
          subjects={[...new Set([...CATEGORIES, ...subjects])]}
        />
      </div>
      <div className="my-5 flex items-center gap-3">
        <p aria-live="polite" className="text-sm font-semibold text-text-muted">
          {rows.length} {rows.length === 1 ? "book" : "books"}
        </p>
        {(q || subj || lang || avail) && (
          <button className="text-link text-sm" onClick={reset}>
            Clear filters <X size={15} />
          </button>
        )}
        <div className="ml-auto flex gap-1">
          {[LayoutGrid, List].map((Icon, i) => (
            <button
              key={i}
              className={
                "rounded-full p-2.5 " +
                (list === !!i ? "bg-primary/10 text-primary" : "text-text-muted hover:bg-surface")
              }
              aria-pressed={list === !!i}
              aria-label={i ? "List view" : "Grid view"}
              onClick={() => setList(!!i)}
            >
              <Icon size={20} />
            </button>
          ))}
        </div>
      </div>
      {loading ? (
        <Skeleton />
      ) : error ? (
        <ErrorBox msg={error} />
      ) : rows.length === 0 ? (
        <Empty text="No books match your search.">
          <button className="btn mt-5" onClick={reset}>
            Show all books
          </button>
        </Empty>
      ) : (
        <div className={list ? "grid gap-4 lg:grid-cols-2" : "book-grid"}>
          {rows.map((b) => (
            <BookCard key={b.id} b={b} list={list} onOpen={() => setPicked(b)} />
          ))}
        </div>
      )}
      <AnimatePresence>
        {picked && <BookPopup key={picked.id} b={picked} onClose={() => setPicked(null)} />}
      </AnimatePresence>
    </section>
  );
}

export function Detail({ id, toast, onBooked, onLock }) {
  const [booking, setBooking] = useState(false);
  useEffect(() => {
    onLock?.(booking);
    return () => onLock?.(false);
  }, [booking, onLock]);
  const initialDates = new URLSearchParams(location.hash.split("?")[1] || "");
  const requestedStart = initialDates.get("start");
  const initialStart = isDateString(requestedStart) ? requestedStart : todayStr();
  const requestedEnd = initialDates.get("end");
  const initialEnd =
    isDateString(requestedEnd) && requestedEnd > initialStart ? requestedEnd : addDays(initialStart, 5);
  const [start, setStart] = useState(initialStart),
    [end, setEnd] = useState(initialEnd);
  const valid = isDateString(start) && isDateString(end) && start >= todayStr() && end > start;
  const {
    data: b,
    loading,
    error,
  } = useFetch(
    `/books/${id}?start=${valid ? start : todayStr()}&end=${valid ? end : addDays(todayStr(), 1)}`,
  );
  const { user } = useAuth();
  const [f, setF] = useState({ name: "", phone: "", email: "", block: "", dorm: "" }),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    if (user)
      setF((p) => ({
        ...p,
        name: p.name || user.name,
        phone: p.phone || user.phone || "",
        email: p.email || user.email,
      }));
    // reuse the phone, block and dorm from the last order
    api("/bookings/mine")
      .then(([last]) => {
        if (!last) return;
        setF((p) => ({
          ...p,
          phone: !p.phone || p.phone === user?.phone ? last.phone_number : p.phone,
          block: p.block || last.block,
          dorm: p.dorm || last.dorm_number,
        }));
      })
      .catch(() => {});
  }, [user]);
  if (loading && !b)
    return (
      <div className="mx-auto max-w-5xl p-10">
        <Skeleton n={1} />
      </div>
    );
  if (error)
    return (
      <div className="mx-auto max-w-5xl p-10">
        <ErrorBox msg={error} />
      </div>
    );
  const n = valid ? daysBetween(start, end) : 0,
    can = valid && b.available_copies > 0;
  const err =
    !start || !end
      ? "Enter both dates"
      : start < todayStr()
        ? "Start date is in the past"
        : end <= start
          ? "Return date must be after start date"
          : !can
            ? "Unavailable for selected dates"
            : "";
  const next = `#/books/${b.id}?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`;
  const submit = async (e) => {
    e.preventDefault();
    if (!user) {
      location.hash = "#/login?next=" + encodeURIComponent(next);
      return;
    }
    setBusy(true);
    try {
      onBooked(
        await api("/bookings", {
          method: "POST",
          body: {
            book_id: b.id,
            customer_name: f.name,
            phone_number: f.phone,
            email: f.email,
            block: f.block,
            dorm_number: f.dorm,
            start_date: start,
            end_date: end,
          },
        }),
        b,
      );
    } catch (x) {
      toast(x.message, true);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="page-shell max-w-[1080px]">
      <a
        href="#/books"
        className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-text-muted hover:text-accent"
      >
        <ArrowLeft size={17} /> Browse books
      </a>
      <div className="grid items-start gap-6 lg:grid-cols-[.85fr_1.15fr] lg:gap-10">
        <div className="grid min-w-0 items-center gap-5 sm:grid-cols-[220px_1fr] lg:block">
          <div className="details-art relative grid place-items-center rounded-2xl py-6 lg:mb-6 lg:py-9">
            <Cover book={b} className="w-[135px] transition sm:w-36 lg:w-52" />
            <button
              type="button"
              className="absolute inset-0 cursor-zoom-in rounded-2xl"
              aria-label={`Enlarge cover of ${b.title}`}
              onClick={(e) => e.currentTarget.nextElementSibling.showModal()}
            >
              <span className="absolute bottom-3 right-3 rounded-full bg-surface p-2 text-primary shadow-card">
                <ZoomIn size={19} />
              </span>
            </button>
            <dialog
              aria-label={b.title}
              className="preview m-auto rounded-2xl bg-surface p-4"
              onClick={(e) => e.currentTarget.close()}
            >
              <Cover book={b} className="w-[min(77vw,46dvh,420px)]" />
              <button type="button" className="btn mt-4 w-full">
                Close
              </button>
            </dialog>
          </div>
          <div className="min-w-0">
            <Badge book={b} />
            <h1 className="mt-3 text-3xl lg:text-4xl">{b.title}</h1>
            <p className="mt-1 text-lg text-text-muted">{b.author}</p>
            <p className="mt-4">{b.description}</p>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <p className="text-sm font-medium text-text-muted">
                {[b.subject, b.course_code].filter(Boolean).join(" · ")}
              </p>
              <Condition c={b.condition} />
            </div>
          </div>
        </div>
        <form onSubmit={submit} onFocus={() => user && setBooking(true)} className="panel min-w-0 space-y-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-2xl">Rental dates</h2>
              <p className="font-bold text-accent">{etb(b.daily_price)} per day</p>
            </div>
            <p className="mt-2 text-sm text-text-muted">
              The return date isn’t included in the rental price.
            </p>
          </div>
          <div className="grid min-[370px]:grid-cols-2 gap-3 sm:grid-cols-[1fr_1fr_0.66fr] [&_input]:mt-1">
            <label className="block text-sm font-semibold">
              Start date
              <input
                type="date"
                className="input px-2"
                required
                min={todayStr()}
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </label>
            <label className="block text-sm font-semibold">
              Return date
              <input
                type="date"
                className="input px-2"
                required
                min={isDateString(start) ? addDays(start, 1) : todayStr()}
                value={end}
                onChange={(e) => setEnd(e.target.value)}
              />
            </label>
            <label className="min-[370px]:col-span-2 block text-sm font-semibold sm:col-auto">
              Days
              <input
                type="number"
                min="1"
                className="input"
                disabled={!isDateString(start)}
                value={n || ""}
                onChange={(e) => {
                  const days = e.target.valueAsNumber;
                  if (!e.target.value) setEnd("");
                  else if (Number.isInteger(days) && days > 0 && days <= daysBetween(start, "9999-12-31"))
                    setEnd(addDays(start, days));
                }}
              />
            </label>
          </div>
          <div
            aria-live="polite"
            className="flex items-center justify-between gap-2 rounded-lg bg-gradient-end px-4 py-3"
          >
            <span className="text-sm">
              {n} day{n === 1 ? "" : "s"} × {etb(b.daily_price)}
            </span>
            <b className="text-lg text-primary">{etb(n * b.daily_price)}</b>
          </div>
          {err && (
            <p role="alert" className="text-sm text-danger">
              {err}
            </p>
          )}
          {!user && (
            <p className="text-sm text-text-muted">
              <a
                className="font-semibold text-primary underline underline-offset-2"
                href={"#/login?next=" + encodeURIComponent(next)}
              >
                Sign in
              </a>{" "}
              or{" "}
              <a
                className="font-semibold text-primary underline underline-offset-2"
                href={"#/register?next=" + encodeURIComponent(next)}
              >
                create an account
              </a>{" "}
              to reserve this book.
            </p>
          )}
          {user && (
            <>
              <h2 className="border-t border-border pt-5 text-2xl">Delivery details</h2>
              <label className="block text-sm font-semibold text-text">
                Full name
                <input
                  className="input mt-1"
                  required
                  maxLength={140}
                  autoComplete="name"
                  placeholder="Enter your full name"
                  value={f.name}
                  onChange={(e) => setF({ ...f, name: e.target.value })}
                />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-text">
                  Phone number
                  <input
                    className="input mt-1"
                    required
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="0911223344"
                    value={f.phone}
                    onChange={(e) => setF({ ...f, phone: e.target.value })}
                  />
                </label>
                <label className="block text-sm font-semibold text-text">
                  Email <span className="font-normal text-text-muted">(optional)</span>
                  <input
                    className="input mt-1"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={f.email}
                    onChange={(e) => setF({ ...f, email: e.target.value })}
                  />
                </label>
              </div>
            </>
          )}
          {user && (
            <fieldset className="grid grid-cols-2 gap-3">
              <legend className="mb-1 font-semibold">Deliver to your dorm</legend>
              {[
                ["block", "Block number", "e.g. 12"],
                ["dorm", "Dorm number", "e.g. 204"],
              ].map(([key, label, hint]) => (
                <label key={key} className="block text-sm font-semibold text-text">
                  {label}
                  <input
                    className="input mt-1"
                    required
                    maxLength={10}
                    placeholder={hint}
                    value={f[key]}
                    onChange={(e) => setF({ ...f, [key]: e.target.value })}
                  />
                </label>
              ))}
            </fieldset>
          )}
          <BookCare />
          <button className="btn w-full" disabled={!can || busy}>
            {busy ? "Reserving…" : user ? "Reserve this book" : "Sign in to reserve"}
          </button>
          {booking && (
            <button
              type="button"
              className="btn2 w-full"
              disabled={busy}
              onFocus={(e) => e.stopPropagation()}
              onClick={() => (location.hash = "#/books")}
            >
              Cancel booking
            </button>
          )}
          <p className="text-xs text-text-muted">
            Your reservation stays pending until the owner approves it. No payment online.
          </p>
        </form>
      </div>
    </section>
  );
}

export const Success = ({ k, book, onEdit }) =>
  !k ? (
    <div className="form-shell">
      <Empty text="No booking to show.">
        <a className="btn mt-4" href="#/lookup">
          Find a booking
        </a>
      </Empty>
    </div>
  ) : (
    <div className="form-shell text-center">
      <Celebrate />
      <span className="success-mark" aria-hidden="true">
        <svg viewBox="0 0 52 52">
          <circle cx="26" cy="26" r="23" pathLength="1" />
          <path d="M15 27l8 8 15-17" pathLength="1" />
        </svg>
      </span>
      <h1 className="form-heading">Reservation received</h1>
      <p className="mt-1 text-text-muted">
        <b className="status pending">Pending approval</b>
      </p>
      <div className="panel my-6 text-left text-sm">
        <p className="mb-4 border-b border-dashed border-border pb-4 text-center text-2xl font-mono font-bold text-primary">
          {k.booking_reference}
        </p>
        {[
          ["Book", book?.title || k.title],
          ["Dates", `${k.start_date} → ${k.end_date}`],
          ["Deliver to", `Block ${k.block}, Dorm ${k.dorm_number}`],
          ["Total", etb(k.total_price)],
        ].map(([a, b]) => (
          <p key={a} className="mt-3 flex justify-between gap-3 text-right">
            <span className="shrink-0 text-text-muted">{a}</span>
            <b>{b}</b>
          </p>
        ))}
      </div>
      <EditOrder key={k.id} k={k} onSaved={onEdit} />
      <div className="panel mb-6 text-left text-sm">
        <h2 className="text-lg">Please take care of the book</h2>
        <p className="mt-2 text-text-muted">
          Protect it while you read: keep it dry and away from food and drinks, use a bookmark instead of folding
          pages, and don’t write or highlight in it.
        </p>
        <h2 className="mt-4 text-lg">Returning it</h2>
        <p className="mt-2 text-text-muted">
          You don’t need to bring it back. We’ll collect it from your dorm (Block {k.block}, Dorm {k.dorm_number}) on{" "}
          {k.end_date}, so please have it ready.
        </p>
      </div>
      <p className="mb-4 text-sm text-text-muted">
        Save your reference and phone number to look up this booking later.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <a className="btn" href="#/account">
          My bookings
        </a>
        <a className="btn2" href="#/lookup">
          Look up a booking
        </a>
      </div>
    </div>
  );

export function Lookup() {
  const [ref, setRef] = useState(""),
    [phone, setPhone] = useState(""),
    [r, setR] = useState(),
    [err, setErr] = useState(""),
    [busy, setBusy] = useState(false),
    [mine, setMine] = useState([]);
  const { user } = useAuth();
  const pick = (k) => {
    setRef(k.booking_reference);
    setPhone(k.phone_number);
  };
  // signed-in readers don't need to remember the reference: fill in the newest one
  useEffect(() => {
    setMine([]);
    if (!user) return;
    api("/bookings/mine")
      .then((list) => {
        setMine(list);
        if (list[0]) {
          setRef((v) => v || list[0].booking_reference);
          setPhone((v) => v || list[0].phone_number);
        }
      })
      .catch(() => {});
  }, [user]);
  const go = async (e) => {
    e.preventDefault();
    setErr("");
    setR();
    setBusy(true);
    try {
      setR(await api(`/bookings/lookup?ref=${encodeURIComponent(ref)}&phone=${encodeURIComponent(phone)}`));
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="form-shell">
      <div className="panel">
        <span className="icon-tile">
          <TicketCheck />
        </span>
        <h1 className="form-heading">Find your booking</h1>
        <p className="mb-5 text-[.95rem] text-text-muted">
          {mine.length
            ? "Your latest booking is already filled in."
            : "Enter your booking reference and phone number. Sign in to have them filled in for you."}
        </p>
        {mine.length > 1 && (
          <div className="mb-4 flex flex-wrap gap-2" aria-label="Your bookings">
            {mine.map((k) => (
              <button key={k.id} type="button" className="btn2" aria-pressed={ref === k.booking_reference} onClick={() => { pick(k); setR(); setErr(""); }}>
                {k.title || k.booking_reference}
              </button>
            ))}
          </div>
        )}
        <form onSubmit={go} className="space-y-4">
          <label className="block text-sm font-semibold">
            Booking reference
            <input
              className="input mt-1"
              required
              placeholder="BK-XXXXXXXX"
              aria-label="Booking reference"
              autoCapitalize="characters"
              value={ref}
              onChange={(e) => setRef(e.target.value)}
            />
          </label>
          <label className="block text-sm font-semibold">
            Phone number
            <input
              className="input mt-1"
              required
              placeholder="0911223344"
              aria-label="Phone number used for the booking"
              inputMode="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </label>
          <button className="btn w-full" disabled={busy}>
            {busy ? "Searching…" : "Find booking"}
          </button>
        </form>
        {err && (
          <div className="mt-4">
            <ErrorBox msg={err} />
          </div>
        )}
      </div>
      {r && (
        <div className="panel mt-4 text-sm" role="status">
          <h2 className="text-xl">{r.title}</h2>
          <p className="mt-1">
            {r.start_date} → {r.end_date}
          </p>
          <p className="mt-1 font-semibold text-primary">{etb(r.total_price)}</p>
          <p className="mt-2 capitalize">
            <b className={`status ${r.status}`}>{r.status}</b>
          </p>
          <p className="mt-2 text-xs text-text-muted">Booking reference: {r.booking_reference}</p>
        </div>
      )}
    </div>
  );
}
