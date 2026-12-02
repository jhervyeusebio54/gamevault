import { useEffect, useRef, useState } from "react";
import { Search, Plus, Check, Star } from "lucide-react";
import { gamesApi } from "../services/api";
import { fetchGames, fetchDeveloper, hasKey, RAWG_PLATFORMS, RAWG_GENRES } from "../services/rawg";
import GameModal from "../components/GameModal";
import { Search, Plus, Check, Star, Eye, EyeOff } from "lucide-react";

const ORDERS = [
  { v: "-added", l: "Most popular" },
  { v: "-rating", l: "Top rated" },
  { v: "-released", l: "Newest" },
  { v: "name", l: "Title A–Z" },
];

export default function GamesPage() {
  const [q, setQ] = useState("");
  const [hideMature, setHideMature] = useState(false);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ ordering: "-added", genre: "", platform: "" });
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [owned, setOwned] = useState(new Set());
  const [adding, setAdding] = useState(null);
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState("");
  const reqId = useRef(0);

  // Wait until the person stops typing before searching
  useEffect(() => {
    const t = setTimeout(() => setSearch(q.trim()), 400);
    return () => clearTimeout(t);
  }, [q]);

  // Which games are already in the library
  useEffect(() => {
    gamesApi.list()
      .then((r) => setOwned(new Set(r.data.map((g) => g.title.toLowerCase()))))
      .catch(() => {});
  }, []);

  const load = async (pageNum, replace) => {
    const id = ++reqId.current;
    setLoading(true);
    setError("");
    try {
      const { results, hasMore } = await fetchGames({ search, page: pageNum, ...filters });
      if (id !== reqId.current) return; // a newer search replaced this one
      setItems((prev) => (replace ? results : [...prev, ...results]));
      setHasMore(hasMore);
      setPage(pageNum);
    } catch {
      if (id === reqId.current) setError("Could not load games. Check your RAWG key and internet connection.");
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  };

  useEffect(() => {
    if (hasKey) load(1, true);
  }, [search, filters]);

  const setF = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });

  const startAdd = async (g) => {
    setAdding(g.rawgId);
    const developer = await fetchDeveloper(g.rawgId);
    setAdding(null);
    const wanted = filters.platform;
    setModal({
      ...g,
      developer,
      platform: g.platforms.includes(wanted) ? wanted : g.platforms[0] || "Other",
      status: "Want to Play",
    });
  };

  const save = async (data) => {
    await gamesApi.create(data);
    setOwned(new Set([...owned, data.title.toLowerCase()]));
    setModal(null);
    setToast(`"${data.title}" added to your library`);
    setTimeout(() => setToast(""), 3000);
  };
const visible = hideMature
  ? items.filter((g) => !["mature", "adults-only"].includes(g.esrb))
  : items;
  if (!hasKey) {
    return (
      <div className="max-w-xl mx-auto p-6">
        <div className="rounded-2xl bg-panel p-6 space-y-2">
          <h1 className="text-xl font-bold">Connect the game database</h1>
          <p className="text-sm text-muted">
            Get a free key at rawg.io/apidocs, then add this line to <code>frontend/.env</code> and restart{" "}
            <code>npm run dev</code>:
          </p>
          <pre className="rounded-lg bg-card p-3 text-sm">VITE_RAWG_KEY=your_key_here</pre>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1600px] mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">Games</h1>

      <div className="rounded-2xl bg-panel p-3 mb-4 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            placeholder="Search 500,000+ games"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            className="w-full pl-9!"
          />
        </div>
        <select value={filters.platform} onChange={setF("platform")}>
          <option value="">All Platforms</option>
          {Object.keys(RAWG_PLATFORMS).map((p) => <option key={p}>{p}</option>)}
        </select>
        <select value={filters.genre} onChange={setF("genre")}>
          <option value="">All Genres</option>
          {Object.keys(RAWG_GENRES).map((g) => <option key={g}>{g}</option>)}
        </select>
        <select value={filters.ordering} onChange={setF("ordering")}>
          {ORDERS.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
        </select>
          <label className="flex items-center gap-2 text-sm text-muted cursor-pointer">
  <input
    type="checkbox"
    checked={hideMature}
    onChange={(e) => setHideMature(e.target.checked)}
    className="accent-accent"
  />
  Hide NSFW games
</label>
      </div>

      {error && <p className="text-red-400 mb-4">{error}</p>}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {visible.map((g) => {
          const inLibrary = owned.has(g.title.toLowerCase());
          return (
            <article key={g.rawgId} className="rounded-xl bg-panel overflow-hidden flex flex-col">
              {g.cover_url ? (
                <img src={g.cover_url} alt={g.title} loading="lazy" className="w-full aspect-3/2 object-cover" />
              ) : (
                <div className="w-full aspect-3/2 grid place-items-center bg-linear-to-br from-accent/60 to-chip text-2xl font-bold">
                  {g.title.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="p-3 flex flex-col gap-1 flex-1">
             <h3 className="font-medium truncate" title={g.title}>{g.title}</h3>
            {g.esrb && (
            <span className="text-[11px] text-muted capitalize">{g.esrb.replace("-", " ")}</span>
                )}
            <p className="text-xs text-muted truncate">
                  {g.release_year || "TBA"} · {g.genreNames.slice(0, 2).join(", ") || "Unknown genre"}
                </p>
                <p className="text-xs text-muted flex items-center gap-1">
                  <Star size={12} className="fill-yellow-400 text-yellow-400" />
                  {g.rating ? g.rating.toFixed(1) : "—"}/5
                  {g.metacritic ? <span className="ml-2">Metacritic {g.metacritic}</span> : null}
                </p>
                <button
                  disabled={inLibrary || adding === g.rawgId}
                  onClick={() => startAdd(g)}
                  className={`mt-auto pt-0 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-medium ${
                    inLibrary ? "bg-chip text-muted" : "bg-linear-to-r from-accent to-accent-2"
                  } disabled:opacity-70`}
                >
                  {inLibrary ? <><Check size={15} /> In library</> : adding === g.rawgId ? "Loading…" : <><Plus size={15} /> Add to library</>}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {loading && <p className="text-muted mt-4">Loading games…</p>}
      {!loading && !error && visible.length === 0 && (
        <p className="text-muted mt-4">No games found. Try a different search or reset the filters.</p>
      )}
      {hasMore && !loading && (
        <div className="text-center mt-6">
          <button onClick={() => load(page + 1, false)} className="px-5 py-2 rounded-lg text-sm bg-chip hover:bg-line">
            Load more
          </button>
        </div>
      )}

      <p className="text-xs text-muted mt-8">
        Game data from <a href="https://rawg.io" target="_blank" rel="noreferrer" className="underline">RAWG</a>
      </p>

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-lg bg-played border border-played-line px-4 py-2 text-sm">
          {toast}
        </div>
      )}

      {modal && <GameModal game={modal} isNew onClose={() => setModal(null)} onSave={save} />}
    </div>
  );
}