import { useState, useEffect, useCallback, useRef } from "react";
import { api, etb, assetUrl } from "./api";
import { Cover, ErrorBox, Empty } from "./ui";
import { CATEGORIES, LANGUAGES } from "./data";
import { Plus, Camera, ImagePlus } from "lucide-react";
import PhotoFramer from "./PhotoFramer";
const blank = {
  title: "",
  author: "",
  description: "",
  subject: "",
  course_code: "",
  cover_image: "",
  total_copies: 1,
  daily_price: 30,
  condition: "Good",
};
const NEXT = {
  pending: [
    ["confirmed", "Confirm"],
    ["cancelled", "Reject"],
  ],
  confirmed: [
    ["active", "Mark rented"],
    ["cancelled", "Cancel"],
  ],
  active: [["returned", "Mark returned"]],
};
export default function Admin({ toast }) {
  const [tab, setTab] = useState("bookings"),
    [stats, setStats] = useState(),
    [books, setBooks] = useState([]),
    [bk, setBk] = useState([]),
    [form, setForm] = useState(null),
    [framing, setFraming] = useState(null), // photo being framed, or null
    [saving, setSaving] = useState(false),
    [err, setErr] = useState("");
  const fileInput = useRef(null),
    cameraInput = useRef(null);
  const editor = useRef(null);
  useEffect(() => {
    if (tab === "books" && editor.current) {
      editor.current.scrollIntoView({ block: "start" });
      editor.current.elements.namedItem("title")?.focus({ preventScroll: true });
    }
  }, [form?.id, tab, !!form]);
  const load = useCallback(async () => {
    setErr("");
    try {
      const [s, b, k] = await Promise.all([api("/admin/stats"), api("/books"), api("/admin/bookings")]);
      setStats(s);
      setBooks(b);
      setBk(k);
    } catch (e) {
      setErr(e.message);
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  const act = async (fn, ok) => {
    try {
      await fn();
      toast(ok);
      load();
    } catch (e) {
      toast(e.message, true);
    }
  };
  const save = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await api(form.id ? `/books/${form.id}` : "/books", {
        method: form.id ? "PUT" : "POST",
        body: form,
      });
      setForm(null);
      toast("Book saved");
      await load();
    } catch (e) {
      toast(e.message, true);
    } finally {
      setSaving(false);
    }
  };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const handleCover = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return toast("Use a JPG, PNG or WebP image", true);
    if (file.size > 10 * 1024 * 1024) return toast("Image must be under 10 MB", true);
    const reader = new FileReader();
    reader.onload = () => setFraming(reader.result);
    reader.readAsDataURL(file);
  };
  return (
    <div className="page-shell">
      <div className="mb-6">
        <h1 className="page-title">Admin dashboard</h1>
        <p className="mt-1 text-sm text-text-muted">
          Manage your book collection, review reservations, and track rentals.
        </p>
      </div>
      {err && <ErrorBox msg={err} />}
      {stats && (
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            ["Books", stats.total_books],
            ["Available today", stats.available_copies],
            ["Occupied today", stats.occupied_today],
            ["Pending", stats.pending],
            ["Active rentals", stats.active],
            ["Revenue", etb(stats.revenue)],
          ].map(([a, b]) => (
            <div key={a} className="rounded-2xl bg-surface p-4 border border-border shadow-card">
              <p className="text-xs text-text-muted">{a}</p>
              <p className="mt-1 text-2xl font-bold text-primary">{b}</p>
            </div>
          ))}
        </div>
      )}
      <div className="mb-5 flex gap-2 border-b border-border pb-4">
        {["bookings", "books"].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            aria-pressed={tab === t}
            className={`rounded-full px-5 py-2.5 text-sm font-semibold capitalize ${tab === t ? "bg-primary text-on-primary" : "bg-surface"}`}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === "bookings" ? (
        bk.length === 0 ? (
          <Empty text="No reservations yet." />
        ) : (
          <div className="admin-table">
            <table className="w-full text-left text-sm" aria-label="Bookings">
              <thead className="text-xs text-text-muted">
                <tr>
                  {["Ref", "Book", "Customer", "Dates", "Total", "Status", "Actions"].map((h) => (
                    <th key={h} className="p-3">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {bk.map((k) => (
                  <tr key={k.id} className="border-t">
                    <td data-label="Reference" className="p-3 font-mono text-xs">
                      {k.booking_reference}
                    </td>
                    <td data-label="Book" className="p-3 font-semibold">
                      {k.title}
                    </td>
                    <td data-label="Customer" className="p-3">
                      <div>
                        {k.customer_name}
                        <br />
                        <span className="text-xs text-text-muted">{k.phone_number}</span>
                        {k.block && (
                          <span className="block text-xs font-semibold">
                            Block {k.block}, Dorm {k.dorm_number}
                          </span>
                        )}
                      </div>
                    </td>
                    <td data-label="Dates" className="p-3">
                      {k.start_date} → {k.end_date}
                    </td>
                    <td data-label="Total" className="p-3">
                      {etb(k.total_price)}
                    </td>
                    <td data-label="Status" className="p-3">
                      <span className={`status ${k.status}`}>{k.status}</span>
                    </td>
                    <td className="actions p-3">
                      {(NEXT[k.status] || []).map(([s, l]) => (
                        <button
                          key={s}
                          className={s === "cancelled" ? "btn2 text-danger" : "btn2"}
                          onClick={() =>
                            act(
                              () =>
                                api(`/admin/bookings/${k.id}/status`, {
                                  method: "PATCH",
                                  body: { status: s },
                                }),
                              `Booking ${s}`,
                            )
                          }
                        >
                          {l}
                        </button>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <div>
          <button className="btn mb-3" onClick={() => setForm(blank)}>
            <Plus size={18} /> Add book
          </button>
          {form && (
            <form ref={editor} onSubmit={save} className="panel mb-6 grid gap-4 sm:grid-cols-2">
              <h2 className="text-2xl sm:col-span-2">{form.id ? "Edit book" : "Add a book"}</h2>
              <datalist id="categories">
                {CATEGORIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
              <datalist id="languages">
                {LANGUAGES.map((l) => (
                  <option key={l} value={l} />
                ))}
              </datalist>
              {[
                ["title", "Title"],
                ["author", "Author"],
                ["subject", "Category"],
                ["course_code", "Language"],
                ["description", "Description"],
              ].map(([k, l]) => (
                <label
                  key={k}
                  className={
                    "grid gap-1 text-sm font-semibold " + (k === "description" ? "sm:col-span-2" : "")
                  }
                >
                  {l}
                  {k === "description" ? (
                    <textarea
                      className="input min-h-24"
                      maxLength={3000}
                      placeholder={l}
                      value={form[k] || ""}
                      onChange={set(k)}
                    />
                  ) : (
                    <input
                      name={k}
                      list={k === "subject" ? "categories" : k === "course_code" ? "languages" : undefined}
                      className="input"
                      required={["title", "author", "subject"].includes(k)}
                      maxLength={k === "title" ? 180 : k === "author" ? 140 : k === "subject" ? 100 : 80}
                      placeholder={l}
                      value={form[k] || ""}
                      onChange={set(k)}
                    />
                  )}
                </label>
              ))}
              <div className="sm:col-span-2 flex items-center gap-3">
                {form.cover_image ? (
                  <img
                    src={assetUrl(form.cover_image)}
                    alt=""
                    className="aspect-[4/5] w-20 shrink-0 rounded border object-cover"
                  />
                ) : (
                  <div className="flex h-24 w-16 shrink-0 items-center justify-center rounded border border-dashed border-text-muted/40 text-[10px] text-text-muted">
                    No cover
                  </div>
                )}
                <div className="space-y-2">
                  <p className="text-sm text-text-muted">Book cover (JPG, PNG or WebP, max 10 MB)</p>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className="btn2" onClick={() => fileInput.current?.click()}>
                      <ImagePlus size={16} /> Choose photo
                    </button>
                    <button type="button" className="btn2" onClick={() => cameraInput.current?.click()}>
                      <Camera size={16} /> Take photo
                    </button>
                    {form.cover_image && (
                      <button type="button" className="btn2" onClick={() => setFraming(form.cover_image)}>
                        Adjust frame
                      </button>
                    )}
                    {form.cover_image && (
                      <button
                        type="button"
                        className="btn2 text-danger"
                        onClick={() => setForm({ ...form, cover_image: "" })}
                      >
                        Remove photo
                      </button>
                    )}
                  </div>
                  <input
                    ref={fileInput}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={handleCover}
                  />
                  <input
                    ref={cameraInput}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    capture="environment"
                    className="hidden"
                    onChange={handleCover}
                  />
                </div>
              </div>
              <label className="grid gap-1 text-sm font-semibold">
                Total copies
                <input
                  className="input"
                  type="number"
                  min="0"
                  step="1"
                  required
                  placeholder="Total copies"
                  value={form.total_copies}
                  onChange={set("total_copies")}
                />
              </label>
              <label className="grid gap-1 text-sm font-semibold">
                Daily price (ETB)
                <input
                  className="input"
                  type="number"
                  min="0"
                  max="1000000"
                  step="0.01"
                  required
                  placeholder="Daily price (ETB)"
                  value={form.daily_price}
                  onChange={set("daily_price")}
                />
              </label>
              <label className="grid gap-1 text-sm font-semibold">
                Condition
                <select className="input" value={form.condition} onChange={set("condition")}>
                  {["New", "Good", "Fair", "Worn"].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <div className="flex items-end gap-2 sm:justify-end">
                <button className="btn" disabled={saving}>
                  Save
                </button>
                <button type="button" className="btn2" onClick={() => setForm(null)}>
                  Cancel
                </button>
              </div>
            </form>
          )}
          {books.length === 0 ? (
            <Empty text="No books in your collection yet. Add your first book above." />
          ) : (
            <div className="admin-table">
              <table className="w-full text-left text-sm" aria-label="Books">
                <thead>
                  <tr>
                    {["Book", "Daily price", "Available", "Condition", "Actions"].map((h) => (
                      <th className="p-3" key={h}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {books.map((b) => (
                    <tr key={b.id} className="border-t first:border-0">
                      <td className="p-3">
                        <div className="flex min-w-0 items-center gap-4">
                          <Cover book={b} className="w-10 shrink-0" />
                          <div className="min-w-0">
                            <p className="font-semibold">{b.title}</p>
                            <p className="text-text-muted">{b.author}</p>
                          </div>
                        </div>
                      </td>
                      <td data-label="Daily price" className="p-3">
                        {etb(b.daily_price)}
                      </td>
                      <td data-label="Available" className="p-3">
                        {b.available_copies}/{b.total_copies} free today
                      </td>
                      <td data-label="Condition" className="p-3">
                        {b.condition}
                      </td>
                      <td className="actions p-3">
                        <button className="btn2" onClick={() => setForm(b)}>
                          Edit
                        </button>
                        <button
                          className="btn2 text-danger"
                          onClick={() =>
                            confirm("Delete this book? Books with booking history cannot be deleted.") &&
                            act(() => api(`/books/${b.id}`, { method: "DELETE" }), "Book deleted")
                          }
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      {framing && (
        <PhotoFramer
          src={framing}
          onCancel={() => setFraming(null)}
          onSave={(cover_image) => {
            setForm((f) => (f ? { ...f, cover_image } : f));
            setFraming(null);
          }}
        />
      )}
    </div>
  );
}
