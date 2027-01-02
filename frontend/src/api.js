// The only file that talks to the backend. Pages just call api(path, options).
export const BRAND = "NatShelf";
const TK = "campusshelf_token";
// The backend address comes from frontend/.env (VITE_API_URL).
const BASE = import.meta.env.VITE_API_URL;

export const getToken = () => {
  try { return localStorage.getItem(TK); } catch { return null; }
};
export const setToken = (t) => {
  try { t ? localStorage.setItem(TK, t) : localStorage.removeItem(TK); } catch {}
};

export const etb = (n) => `${Number(n).toLocaleString()} ETB`;
export const todayStr = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Addis_Ababa" });
export const addDays = (d, n) =>
  new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
export const daysBetween = (a, b) =>
  Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
// short cover links need the backend address in front of them
export const assetUrl = (u) => (u?.startsWith("/books/") ? BASE + u : u);

export const EDIT_SECONDS = 30 * 60; // how long a new order can still be changed

// Adds the token and JSON, and turns error replies into thrown errors.
export async function api(path, { method = "GET", body } = {}) {
  const token = getToken();
  const headers = {};
  if (body) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Cannot reach the server. Is the backend running?");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // the saved login expired, so sign the user out
    if (res.status === 401 && token && path !== "/auth/login") {
      setToken(null);
      dispatchEvent(new Event("auth:expired"));
    }
    throw new Error(data.message || "Something went wrong");
  }
  return data;
}