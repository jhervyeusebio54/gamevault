import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Gamepad2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      mode === "login" ? await login(form) : await register(form);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Cannot reach the server.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen grid place-items-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl bg-panel border border-line p-8 flex flex-col gap-4">
        <div className="flex items-center gap-2 text-xl font-bold">
          <span className="grid place-items-center w-9 h-9 rounded-lg bg-gradient-to-br from-accent to-accent-2">
            <Gamepad2 size={20} />
          </span>
          GameVault
        </div>
        <p className="text-sm text-muted">
          {mode === "login" ? "Log in to open your collection." : "Create an account to start your collection."}
        </p>
        {mode === "register" && (
          <input required placeholder="Username" value={form.username} onChange={set("username")} />
        )}
        <input required type="email" placeholder="Email" value={form.email} onChange={set("email")} />
        <input required type="password" minLength={6} placeholder="Password" value={form.password} onChange={set("password")} />
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button disabled={busy} className="py-2.5 rounded-lg font-medium bg-gradient-to-r from-accent to-accent-2 disabled:opacity-60">
          {busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
        </button>
        <button
          type="button"
          onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}
          className="text-sm text-muted hover:text-ink"
        >
          {mode === "login" ? "No account yet? Sign up" : "Already have an account? Log in"}
        </button>
      </form>
    </div>
  );
}
