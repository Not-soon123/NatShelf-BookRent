
import { useState, useEffect, useCallback } from "react";
import { Navbar, Toasts } from "./ui";
import {
  Home,
  Catalog,
  Detail,
  Success,
  Lookup,
  How,
  Contact,
  Footer,
} from "./pages";
import { AuthProvider } from "./auth";
import { AuthPage, Account, RequireLogin, RequireAdmin } from "./authpages";
import Admin from "./Admin";

const PAGE_TITLES = {
  "#/books": "Browse books",
  "#/how": "How renting works",
  "#/contact": "Contact",
  "#/login": "Sign in",
  "#/register": "Create account",
  "#/account": "My bookings",
  "#/admin": "Admin dashboard",
  "#/lookup": "Find your booking",
  "#/success": "Reservation",
};

export default function App() {
  const [locked, setLocked] = useState(false);
  const [hash, setHash] = useState(location.hash || "#/");
  const [toasts, setToasts] = useState([]);

  const [done, setDone] = useState(() => {
    try {
      return JSON.parse(
        sessionStorage.getItem("natbook:last-booking") || "null"
      );
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const f = () => {
      setHash(location.hash || "#/");
      window.scrollTo({ top: 0, behavior: "instant" });
    };

    addEventListener("hashchange", f);
    return () => removeEventListener("hashchange", f);
  }, []);

  const toast = useCallback((msg, err) => {
    const id = Date.now() + Math.random();

    setToasts((t) => [...t, { id, msg, err }]);

    setTimeout(() => {
      setToasts((t) => t.filter((x) => x.id !== id));
    }, 3500);
  }, []);

  const path = hash.split("?")[0];
  const m = path.match(/^#\/books\/(\d+)$/);

  useEffect(() => {
    const title =
      PAGE_TITLES[path] ||
      (path.startsWith("#/books/") ? "Book details" : "");

    document.title = title
      ? title + " · NatShelf"
      : "NatShelf – Amharic and English Book Rentals";
  }, [path]);

  let page = <Home />;

  if (m) {
    page = (
      <Detail
        key={m[1]}
        id={m[1]}
        toast={toast}
        onLock={setLocked}
        onBooked={(k, b) => {
          const result = { k, b };

          setDone(result);

          try {
            sessionStorage.setItem(
              "natbook:last-booking",
              JSON.stringify(result)
            );
          } catch {}

          toast("Reservation created");
          location.hash = "#/success";
        }}
      />
    );
  } else if (path === "#/books") {
    page = <Catalog key={hash} />;
  } else if (path === "#/success") {
    page = (
      <Success
        k={done?.k}
        book={done?.b}
        onEdit={(k) => {
          const result = { ...done, k };
          setDone(result);

          try {
            sessionStorage.setItem(
              "natbook:last-booking",
              JSON.stringify(result)
            );
          } catch {}
        }}
      />
    );
  } else if (path === "#/lookup") {
    page = <Lookup />;
  } else if (path === "#/how") {
    page = <How />;
  } else if (path === "#/contact") {
    page = <Contact />;
  } else if (path === "#/login") {
    page = <AuthPage mode="login" toast={toast} />;
  } else if (path === "#/register") {
    page = <AuthPage mode="register" toast={toast} />;
  } else if (path === "#/account") {
    page = (
      <RequireLogin>
        <Account />
      </RequireLogin>
    );
  } else if (path === "#/admin") {
    page = (
      <RequireAdmin>
        <Admin toast={toast} />
      </RequireAdmin>
    );
  }

  const isAuthPage = path === "#/login" || path === "#/register";

  return (
    <AuthProvider>
      {!isAuthPage && <Navbar path={path} locked={locked} />}

      <main key={path} className="min-h-[70vh] animate-page">
        {page}
      </main>

      {path === "#/" && <Footer />}

      <Toasts items={toasts} />
    </AuthProvider>
  );
}
