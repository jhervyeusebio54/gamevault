import { useNavigate } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import GenreFilter from "../components/GenreFilter";
import {
  Gamepad2, Heart, Play, Trophy, XCircle, List, LayoutList, LayoutGrid,
  Search, Plus,
} from "lucide-react";
import { gamesApi } from "../services/api";
import GameDetailModal from "../components/GameDetailModal";
import GameCard from "../components/GameCard";
import GameModal, { PLATFORMS, GENRES } from "../components/GameModal";

const SIDEBAR = [
  { key: "", label: "All Games", icon: Gamepad2, color: "#8b7cf6" },
  { key: "Want to Play", label: "Want to Play", icon: Heart, color: "#f472b6" },
  { key: "Currently Playing", label: "Currently Playing", icon: Play, color: "#60a5fa" },
  { key: "Completed", label: "Completed", icon: Trophy, color: "#3ddc6b" },
  { key: "Dropped", label: "Dropped", icon: XCircle, color: "#f87171" },
];

const SORTS = [
  { v: "recent", l: "Recently added" },
  { v: "title", l: "Title A–Z" },
  { v: "hours", l: "Most played" },
  { v: "rating", l: "Top rated" },
  { v: "year", l: "Newest release" },
];

const VIEWS = [
  { v: "list", icon: List, cols: "grid-cols-1" },
  { v: "cards", icon: LayoutList, cols: "grid-cols-1 md:grid-cols-2 2xl:grid-cols-3" },
  { v: "grid", icon: LayoutGrid, cols: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-7" },
];

const defaults = { status: "", platform: "", genres: [], year: "", q: "", sort: "recent" };

export default function HomePage() {
  const navigate = useNavigate();
const [choice, setChoice] = useState(false);
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState(defaults);
  const [view, setView] = useState("cards");
  const [modal, setModal] = useState(null);
  const [detail, setDetail] = useState(null);

  const load = async () => {
    try {
      setGames((await gamesApi.list()).data);
    } catch {
      setError("Could not load your games. Is the backend running?");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const setF = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });

  const counts = useMemo(() => {
    const c = { "": games.length };
    games.forEach((g) => (c[g.status] = (c[g.status] || 0) + 1));
    return c;
  }, [games]);

  const years = useMemo(
    () => [...new Set(games.map((g) => g.release_year).filter(Boolean))].sort((a, b) => b - a),
    [games]
  );

  const shown = useMemo(() => {
   const { status, platform, genres, year, q, sort } = filters;
    const out = games.filter(
      (g) =>
        (!status || g.status === status) &&
        (!platform || g.platform === platform) &&
        (!genres.length || genres.some((x) => g.genre.split(",").map((s) => s.trim()).includes(x))) &&
        (!year || String(g.release_year) === year) &&
        (!q || g.title.toLowerCase().includes(q.toLowerCase()))
    );
    const by = {
      title: (a, b) => a.title.localeCompare(b.title),
      hours: (a, b) => b.hours_played - a.hours_played,
      rating: (a, b) => (b.rating || 0) - (a.rating || 0),
      year: (a, b) => (b.release_year || 0) - (a.release_year || 0),
    }[sort];
    return by ? [...out].sort(by) : out;
  }, [games, filters]);

  const save = async (data) => {
    if (modal && modal !== "new") await gamesApi.update(modal.id, data);
    else await gamesApi.create(data);
    setModal(null);
    load();
  };

  const remove = async (game) => {
    if (!window.confirm(`Remove "${game.title}" from your collection?`)) return;
    await gamesApi.remove(game.id);
    setGames((g) => g.filter((x) => x.id !== game.id));
  };

  const activeView = VIEWS.find((v) => v.v === view);
  const title = SIDEBAR.find((s) => s.key === filters.status)?.label;

  return (
    <div className="max-w-[1600px] mx-auto p-4 flex flex-col lg:flex-row gap-5">
      {/* Sidebar */}
      <aside className="lg:w-72 shrink-0">
        <nav className="rounded-2xl bg-panel p-3 flex lg:flex-col gap-1 overflow-x-auto lg:sticky lg:top-[72px]">
          {SIDEBAR.map(({ key, label, icon: Icon, color }) => {
            const active = filters.status === key;
            return (
              <button
                key={label}
                onClick={() => setFilters({ ...filters, status: key })}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm whitespace-nowrap transition-colors ${
                  active ? "bg-gradient-to-r from-accent to-accent-2 text-white" : "text-ink hover:bg-chip"
                }`}
              >
 <Icon size={20} style={{ color: active ? "#fff" : color }} /> 
                <span className="flex-1 text-left">{label}</span>
                <span className="text-xs text-muted" style={active ? { color: "#e5e1ff" } : undefined}>
                  {counts[key] || 0}
                </span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main */}
      <main className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold">{title}</h1>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setChoice(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium bg-gradient-to-r from-accent to-accent-2"
            >
              <Plus size={16} /> Add game
            </button>
            <div className="flex rounded-lg bg-panel p-1">
              {VIEWS.map(({ v, icon: Icon }) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  title={`${v} view`}
                  className={`p-2 rounded-md ${view === v ? "bg-accent text-white" : "text-muted hover:text-ink"}`}
                >
                  <Icon size={18} />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Filter bar */}
        <div className="rounded-2xl bg-panel p-3 mb-4 flex flex-wrap items-center gap-2">
          <select value={filters.platform} onChange={setF("platform")}>
            <option value="">All Platforms</option>
            {PLATFORMS.map((p) => <option key={p}>{p}</option>)}
          </select>
        <GenreFilter
          options={GENRES}
          value={filters.genres}
          onChange={(v) => setFilters({ ...filters, genres: v })}
        />
          <select value={filters.year} onChange={setF("year")}>
            <option value="">All Years</option>
            {years.map((y) => <option key={y}>{y}</option>)}
          </select>
          <select value={filters.sort} onChange={setF("sort")}>
            {SORTS.map((s) => <option key={s.v} value={s.v}>{s.l}</option>)}
          </select>
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input placeholder="Search titles" value={filters.q} onChange={setF("q")} className="!pl-9" />
          </div>
          <span className="ml-auto text-xs text-muted">{shown.length} games</span>
          <button
            onClick={() => setFilters(defaults)}
            className="px-3 py-2 rounded-lg text-xs bg-card border border-line hover:bg-chip"
          >
            Reset Filters
          </button>
        </div>

        {error && <p className="text-red-400 mb-4">{error}</p>}
        {loading ? (
          <p className="text-muted">Loading your library…</p>
        ) : shown.length === 0 ? (
          <div className="rounded-2xl bg-panel p-10 text-center text-muted">
            {games.length === 0 ? (
              <>
                <p className="mb-3">Your vault is empty.</p>
                <button onClick={() => setChoice(true)} className="px-4 py-2 rounded-lg text-sm text-white bg-gradient-to-r from-accent to-accent-2">
           Add your first game
        </button>
              </>
            ) : (
              "No games match these filters. Try resetting them."
            )}
          </div>
        ) : (
          <div className={`grid gap-4 ${activeView.cols}`}>
            {shown.map((g) => (
              <GameCard key={g.id} game={g} view={view} onOpen={setDetail} onEdit={setModal} onDelete={remove} />
            ))}
          </div>
        )}
      </main>
                {choice && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-black/70 p-4" onClick={() => setChoice(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl bg-panel border border-line p-6 space-y-3">
            <h2 className="text-xl font-semibold">Add a game</h2>
            <button
              onClick={() => navigate("/games")}
              className="w-full text-left p-4 rounded-xl bg-card hover:bg-chip border border-line"
            >
              <div className="font-medium">Choose from the game list</div>
              <div className="text-sm text-muted">Search 500,000+ games and add one with its cover and details filled in.</div>
            </button>
            <button
              onClick={() => { setChoice(false); setModal("new"); }}
              className="w-full text-left p-4 rounded-xl bg-card hover:bg-chip border border-line"
            >
              <div className="font-medium">Add manually</div>
              <div className="text-sm text-muted">Type in the details yourself.</div>
            </button>
          </div>
        </div>
      )}
      
      {detail && (
  <GameDetailModal
    game={detail}
    onClose={() => setDetail(null)}
    footer={
      <>
        <button
          onClick={() => { const g = detail; setDetail(null); remove(g); }}
          className="px-4 py-2 rounded-lg text-sm bg-chip hover:bg-line text-red-400"
        >
          Delete
        </button>
        <button
          onClick={() => { const g = detail; setDetail(null); setModal(g); }}
          className="px-4 py-2 rounded-lg text-sm font-medium bg-linear-to-r from-accent to-accent-2"
        >
          Edit
        </button>
      </>
    }
  />
)}
      {modal && (
        <GameModal game={modal === "new" ? null : modal} onClose={() => setModal(null)} onSave={save} />
      )}
    </div>
  );
}