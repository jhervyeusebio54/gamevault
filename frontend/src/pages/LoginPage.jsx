import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  Gamepad2, Search, ListChecks, Star, LayoutDashboard, Eye, EyeOff, X, ArrowRight,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { fetchGames, hasKey } from "../services/rawg";

/* ---------- cover art from RAWG (cached for 24h, age-rated games only) ---------- */

const CACHE_KEY = "gv_landing_covers_v2";
const SAFE = ["everyone", "everyone-10-plus", "teen"];

async function loadCovers() {
  try {
    const raw = JSON.parse(localStorage.getItem(CACHE_KEY));
    if (raw && Date.now() - raw.t < 864e5 && raw.items?.length) return raw.items;
  } catch {}

  const pages = await Promise.all(
    [1, 2].map((p) => fetchGames({ ordering: "-added", page: p }).catch(() => ({ results: [] })))
  );
  const seen = new Set();
  const items = pages
    .flatMap((p) => p.results)
    .filter((g) => {
      if (!g.cover_url || !SAFE.includes(g.esrb) || seen.has(g.rawgId)) return false;
      seen.add(g.rawgId);
      return true;
    })
    .slice(0, 16)
    .map((g) => ({ id: g.rawgId, title: g.title, cover: g.cover_url }));

  if (items.length) {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), items })); } catch {}
  }
  return items;
}

const FEATURES = [
  { icon: Search, title: "Find any game", text: "Search 500,000+ games and add one with its cover and details already filled in." },
  { icon: ListChecks, title: "Track your progress", text: "Mark games as Want to Play, Currently Playing, Completed or Dropped." },
  { icon: Star, title: "Rate and review", text: "Keep your own rating, hours played and notes for every game." },
  { icon: LayoutDashboard, title: "See your stats", text: "A dashboard with your totals, hours played and favorite genres." },
];

const glowBtn =
  "bg-linear-to-r from-accent to-accent-2 text-white font-medium shadow-lg shadow-accent/30 hover:shadow-accent/50 transition motion-safe:hover:-translate-y-0.5";

/* ---------- small pieces ---------- */

function Logo() {
  return (
    <div className="flex items-center gap-2 font-bold text-lg">
      <span className="grid place-items-center w-8 h-8 rounded-lg bg-linear-to-br from-accent to-accent-2">
        <Gamepad2 size={18} />
      </span>
      GameVault
    </div>
  );
}

// Slanted rows of covers scrolling in alternating directions, dimmed so text stays readable
const ROWS = [
  { offset: 0, duration: "70s", reverse: false },
  { offset: 3, duration: "90s", reverse: true },
  { offset: 6, duration: "75s", reverse: false },
  { offset: 9, duration: "95s", reverse: true },
  { offset: 12, duration: "80s", reverse: false },
];

function CoverBackdrop({ covers }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -inset-x-1/4 inset-y-0 -rotate-6 flex flex-col justify-center gap-3 opacity-70">
        {ROWS.map((row, r) => {
          const tiles = Array.from({ length: 14 }, (_, i) => covers[(i + row.offset) % covers.length]);
          return (
            <div
              key={r}
              className="gv-marquee flex w-max gap-3"
              style={{
                animationDuration: row.duration,
                animationDirection: row.reverse ? "reverse" : "normal",
              }}
            >
              {[...tiles, ...tiles].map((c, i) => (
                <img
                  key={i}
                  src={c.cover}
                  alt=""
                  decoding="async"
                  className="h-28 w-44 sm:h-36 sm:w-56 shrink-0 rounded-lg object-cover"
                />
              ))}
            </div>
          );
        })}
      </div>
      {/* darker in the middle (behind the text), lighter at the edges */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(18,21,29,.92) 0%, rgba(18,21,29,.68) 55%, rgba(18,21,29,.3) 100%)",
        }}
      />
      {/* fade into the rest of the page */}
      <div className="absolute inset-x-0 bottom-0 h-40 bg-linear-to-t from-page to-transparent" />
    </div>
  );
}

function Field({ label, error, children }) {
  return (
    <label className="flex flex-col gap-1 text-sm text-muted">
      {label}
      {children}
      {error && <span role="alert" className="text-xs text-red-400">{error}</span>}
    </label>
  );
}

/* ---------- the log in / sign up pop-up ---------- */

const validate = (mode, f) => {
  const e = {};
  if (mode === "register" && f.username.trim().length < 2) e.username = "Pick a username with at least 2 characters.";
  if (!/^\S+@\S+\.\S+$/.test(f.email)) e.email = "Enter a valid email address.";
  if (f.password.length < 6) e.password = "Password must be at least 6 characters.";
  return e;
};

// Decide which field a server message belongs to (null = show it under the form)
const fieldFor = (msg) =>
  /already registered|valid email/i.test(msg) ? "email" : /at least 6/i.test(msg) ? "password" : null;

function AuthModal({ mode, setMode, onClose, onSubmit }) {
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const isLogin = mode === "login";

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const set = (k) => (e) => {
    setForm({ ...form, [k]: e.target.value });
    if (errors[k]) setErrors({ ...errors, [k]: undefined });
  };

  const switchTo = (m) => {
    setMode(m);
    setErrors({});
    setFormError("");
  };

  const submit = async (e) => {
    e.preventDefault();
    const v = validate(mode, form);
    if (Object.keys(v).length) {
      setErrors(v);
      return;
    }
    setBusy(true);
    setFormError("");
    try {
      await onSubmit(mode, form);
    } catch (err) {
      const msg = err.response?.data?.message || "Cannot reach the server.";
      const f = fieldFor(msg);
      if (f) setErrors({ [f]: msg });
      else setFormError(msg);
      setBusy(false);
    }
  };

  const bad = (k) => (errors[k] ? "border-red-400!" : "");

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/70 backdrop-blur-sm p-3"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isLogin ? "Log in" : "Sign up"}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-sm rounded-2xl bg-panel border border-line p-5 sm:p-6 shadow-2xl"
      >
        <button onClick={onClose} aria-label="Close" className="absolute top-3 right-3 p-1.5 text-muted hover:text-ink">
          <X size={18} />
        </button>

        <div className="grid grid-cols-2 rounded-lg bg-card p-1 mb-5 mr-8">
          {["login", "register"].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => switchTo(m)}
              className={`py-1.5 rounded-md text-sm font-medium transition-colors ${
                mode === m ? "bg-accent text-white" : "text-muted hover:text-ink"
              }`}
            >
              {m === "login" ? "Log in" : "Sign up"}
            </button>
          ))}
        </div>

        <h2 className="text-xl font-semibold">{isLogin ? "Welcome back" : "Create your vault"}</h2>
        <p className="text-sm text-muted mb-4">
          {isLogin ? "Log in to open your collection." : "It's free and takes about a minute."}
        </p>

        <form onSubmit={submit} noValidate className="flex flex-col gap-3">
          {!isLogin && (
            <Field label="Username" error={errors.username}>
              <input
                autoFocus
                autoComplete="username"
                value={form.username}
                onChange={set("username")}
                className={bad("username")}
              />
            </Field>
          )}
          <Field label="Email" error={errors.email}>
            <input
              autoFocus={isLogin}
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={set("email")}
              className={bad("email")}
            />
          </Field>
          <Field label="Password" error={errors.password}>
            <div className="relative">
              <input
                type={show ? "text" : "password"}
                autoComplete={isLogin ? "current-password" : "new-password"}
                value={form.password}
                onChange={set("password")}
                className={`w-full pr-10! ${bad("password")}`}
              />
              <button
                type="button"
                onClick={() => setShow(!show)}
                aria-label={show ? "Hide password" : "Show password"}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted hover:text-ink"
              >
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </Field>

          {formError && <p role="alert" className="text-sm text-red-400">{formError}</p>}

          <button disabled={busy} className={`mt-1 py-2.5 rounded-lg disabled:opacity-60 ${glowBtn}`}>
            {busy ? "Please wait…" : isLogin ? "Log in" : "Create account"}
          </button>
        </form>

        <button
          type="button"
          onClick={() => switchTo(isLogin ? "register" : "login")}
          className="mt-4 w-full text-sm text-muted hover:text-ink"
        >
          {isLogin ? "No account yet? Sign up" : "Already have an account? Log in"}
        </button>
      </div>
    </div>
  );
}

/* ---------- the page ---------- */

export default function LoginPage() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(null); // null | "login" | "register"
  const [covers, setCovers] = useState([]);

  useEffect(() => {
    if (!hasKey) return;
    let alive = true;
    loadCovers().then((c) => alive && setCovers(c)).catch(() => {});
    return () => { alive = false; };
  }, []);

  if (user) return <Navigate to="/" replace />;

  const handleSubmit = async (mode, form) => {
    if (mode === "login") await login(form);
    else await register(form);
    navigate("/");
  };

  return (
    <div className="relative min-h-dvh overflow-x-hidden">
      {/* Top bar + hero share one background */}
      <div className="relative overflow-hidden">
        {covers.length >= 4 ? (
          <CoverBackdrop covers={covers} />
        ) : (
          <div
            aria-hidden
            className="pointer-events-none absolute -top-40 left-1/2 h-[500px] w-[700px] -translate-x-1/2 rounded-full bg-accent/20 blur-3xl"
          />
        )}

        <header className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Logo />
          <div className="flex items-center gap-1 sm:gap-2">
            <button onClick={() => setOpen("login")} className="px-3 py-2 rounded-lg text-sm text-ink/80 hover:text-ink">
              Log in
            </button>
            <button onClick={() => setOpen("register")} className={`px-4 py-2 rounded-lg text-sm ${glowBtn}`}>
              Sign up
            </button>
          </div>
        </header>

        <section className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 pt-14 pb-24 lg:pt-24 lg:pb-36 text-center">
          <p className="gv-fade-up inline-flex items-center gap-2 rounded-full border border-line bg-panel/60 backdrop-blur px-3 py-1 text-xs text-ink/80">
            <span className="h-1.5 w-1.5 rounded-full bg-played-line" /> Free to use
          </p>
          <h1
            className="gv-fade-up mt-5 text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight tracking-tight"
            style={{ animationDelay: "0.08s" }}
          >
            Your whole game collection, in{" "}
            <span className="bg-linear-to-r from-accent to-accent-2 bg-clip-text text-transparent">one vault</span>
          </h1>
          <p
            className="gv-fade-up mt-5 mx-auto max-w-xl text-base sm:text-lg text-ink/80"
            style={{ animationDelay: "0.16s" }}
          >
            Add the games you own, track what you're playing, rate and review them, and see your stats at a glance.
          </p>
          <div className="gv-fade-up mt-8 flex flex-wrap justify-center gap-3" style={{ animationDelay: "0.24s" }}>
            <button
              onClick={() => setOpen("register")}
              className={`inline-flex items-center gap-2 px-6 py-3 rounded-xl ${glowBtn}`}
            >
              Get started free <ArrowRight size={18} />
            </button>
            <button
              onClick={() => setOpen("login")}
              className="px-6 py-3 rounded-xl border border-line bg-panel/60 backdrop-blur text-sm hover:bg-chip transition-colors"
            >
              I already have an account
            </button>
          </div>
        </section>
      </div>

      <main className="relative z-10">
        {/* Features */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <h2 className="text-2xl sm:text-3xl font-bold text-center mb-8">Everything in one place</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div
                key={title}
                className="rounded-2xl bg-panel border border-line p-5 transition-colors hover:border-accent/50"
              >
                <span className="grid place-items-center w-10 h-10 rounded-xl bg-chip text-accent mb-3">
                  <Icon size={20} />
                </span>
                <h3 className="font-semibold mb-1">{title}</h3>
                <p className="text-sm text-muted">{text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Closing call to action */}
        <section className="max-w-4xl mx-auto px-4 sm:px-6 pb-16">
          <div className="rounded-3xl border border-line bg-linear-to-br from-accent/20 to-accent-2/10 p-8 sm:p-12 text-center">
            <h2 className="text-2xl sm:text-3xl font-bold">Ready to start your vault?</h2>
            <p className="mt-2 text-muted">Create a free account and add your first game in a minute.</p>
            <button onClick={() => setOpen("register")} className={`mt-6 px-6 py-3 rounded-xl ${glowBtn}`}>
              Sign up free
            </button>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-line py-6 text-center text-xs text-muted">
        © GameVault · Game data from{" "}
        <a href="https://rawg.io" target="_blank" rel="noreferrer" className="underline">RAWG</a>
      </footer>

      {open && (
        <AuthModal mode={open} setMode={setOpen} onClose={() => setOpen(null)} onSubmit={handleSubmit} />
      )}
    </div>
  );
}