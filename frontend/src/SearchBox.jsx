import { useState, useId, useEffect } from "react";
import { Search } from "lucide-react";
import { Cover } from "./ui";

// Search field that lists matching books while the user types.
export default function SearchBox({ books, value, onChange, onSubmit, onPick, className = "" }) {
  const [own, setOwn] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const id = useId();
  const q = value ?? own;
  const t = q.trim().toLowerCase();
  const matches = t
    ? (books || [])
        .filter((b) =>
          [b.title, b.author, b.subject, b.course_code].some((x) => (x || "").toLowerCase().includes(t)),
        )
        // titles that start with the typed text come first
        .sort((a, b) => b.title.toLowerCase().startsWith(t) - a.title.toLowerCase().startsWith(t))
        .slice(0, 6)
    : [];
  const show = open && t && books;
  useEffect(() => {
    if (show && active >= 0) document.getElementById(id + "-" + active)?.scrollIntoView({ block: "nearest" });
  }, [active, show, id]);
  // show the preview first, the same as clicking a book
  const pick = (b) => {
    setOpen(false);
    document.activeElement?.blur(); // so the list does not reopen when the preview closes
    onPick(b);
  };
  const type = (v) => {
    setOwn(v);
    onChange?.(v);
    setOpen(true);
    setActive(-1);
  };
  const keys = (e) => {
    if (e.key === "Escape") setOpen(false);
    if (!show || !matches.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) =>
        i < 0 && step < 0 ? matches.length - 1 : (i + step + matches.length) % matches.length,
      );
    }
  };
  return (
    <form
      role="search"
      className={`search-box relative flex items-center ${className}`}
      onSubmit={(e) => {
        e.preventDefault();
        setOpen(false);
        if (show && matches[active]) pick(matches[active]);
        else onSubmit?.(q.trim());
      }}
    >
      <Search className="pointer-events-none absolute left-4 text-text-muted" size={20} aria-hidden="true" />
      <input
        type="search"
        className="min-w-0 flex-1 bg-transparent py-3 pl-[2.9rem] pr-2 text-base text-text outline-none placeholder:text-text-muted"
        placeholder="Search by title or author"
        aria-label="Search books"
        role="combobox"
        aria-expanded={!!show}
        aria-controls={id}
        aria-activedescendant={show && matches[active] ? `${id}-${active}` : undefined}
        autoComplete="off"
        value={q}
        onChange={(e) => type(e.target.value)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={keys}
      />
      {show && (
        <ul
          id={id}
          role="listbox"
          className="absolute left-0 right-0 top-full z-30 mt-2 max-h-[min(46dvh,26rem)] overflow-y-auto overscroll-contain rounded-xl border border-border bg-surface py-1 shadow-pop"
        >
          {matches.map((b, i) => (
            <li
              key={b.id}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(b)}
              onMouseEnter={() => setActive(i)}
              className={`flex cursor-pointer items-center gap-3 px-3 py-2 ${i === active ? "bg-primary/10" : ""}`}
            >
              <Cover book={b} className="w-8 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-text">{b.title}</span>
                <span className="block truncate text-xs text-text-muted">{b.author}</span>
              </span>
            </li>
          ))}
          {!matches.length && (
            <li className="break-words px-4 py-3 text-sm text-text-muted">No books match “{q.trim()}”</li>
          )}
        </ul>
      )}
    </form>
  );
}
