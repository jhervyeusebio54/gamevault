import { useState } from "react";
import { X } from "lucide-react";

export const PLATFORMS = ["PC", "PlayStation 5", "PlayStation 4", "Xbox Series X|S", "Xbox One", "Nintendo Switch", "Mobile", "Other"];
export const GENRES = ["Action", "Adventure", "RPG", "Platformer", "Shooter", "Puzzle", "Racing", "Sports", "Strategy", "Simulation", "Horror", "Fighting", "Indie", "Arcade", "Casual", "Family", "Massively Multiplayer", "Card", "Board Games", "Educational", "Other"];
export const STATUSES = ["Want to Play", "Currently Playing", "Completed", "Dropped"];

const empty = {
  title: "", developer: "", platform: "PC", genre: "Action", release_year: "",
  cover_url: "", status: "Want to Play", hours_played: 0, rating: "", review: "",
};

function Field({ label, children, className = "" }) {
  return (
    <label className={`flex flex-col gap-1 text-sm text-muted ${className}`}>
      {label}
      {children}
    </label>
  );
}

export default function GameModal({ game, onClose, onSave }) {
  const [f, setF] = useState(game ? { ...empty, ...game, rating: game.rating ?? "", release_year: game.release_year ?? "" } : empty);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await onSave(f);
    } catch (err) {
      setError(err.response?.data?.message || "Could not save the game.");
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-black/70 p-4" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-panel border border-line p-6 grid grid-cols-2 gap-4"
      >
        <div className="col-span-2 flex items-center justify-between">
          <h2 className="text-xl font-semibold">{game ? "Edit game" : "Add a game"}</h2>
          <button type="button" onClick={onClose} className="p-1 text-muted hover:text-ink"><X size={20} /></button>
        </div>

        <Field label="Title" className="col-span-2">
          <input required value={f.title} onChange={set("title")} />
        </Field>
        <Field label="Developer"><input value={f.developer || ""} onChange={set("developer")} /></Field>
        <Field label="Release year">
          <input type="number" min="1970" max="2100" value={f.release_year} onChange={set("release_year")} />
        </Field>
        <Field label="Platform">
          <select value={f.platform} onChange={set("platform")}>{PLATFORMS.map((p) => <option key={p}>{p}</option>)}</select>
        </Field>
        <Field label="Genre">
          <select value={f.genre} onChange={set("genre")}>{GENRES.map((g) => <option key={g}>{g}</option>)}</select>
        </Field>
        <Field label="Status">
          <select value={f.status} onChange={set("status")}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        </Field>
        <Field label="Hours played">
          <input type="number" min="0" step="0.5" value={f.hours_played} onChange={set("hours_played")} />
        </Field>
        <Field label="Cover image URL" className="col-span-2">
          <input type="url" placeholder="https://…" value={f.cover_url || ""} onChange={set("cover_url")} />
        </Field>
        <Field label={`Rating ${f.rating ? `(${f.rating}/5)` : "(not rated)"}`} className="col-span-2">
        <input
           type="range" min="0" max="5" value={f.rating || 0}
            onChange={(e) => setF({ ...f, rating: e.target.value === "0" ? "" : e.target.value })}
            className="accent-accent !p-0 !border-0 !bg-transparent"
          />
        </Field>
        <Field label="Review" className="col-span-2">
          <textarea rows={3} value={f.review || ""} onChange={set("review")} placeholder="What did you think?" />
        </Field>

        {error && <p className="col-span-2 text-sm text-red-400">{error}</p>}
        <div className="col-span-2 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-sm bg-chip hover:bg-line">Cancel</button>
          <button disabled={saving} className="px-4 py-2 rounded-lg text-sm font-medium bg-gradient-to-r from-accent to-accent-2 disabled:opacity-60">
            {saving ? "Saving…" : "Save game"}
          </button>
        </div>
      </form>
    </div>
  );
}