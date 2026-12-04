import { useEffect, useRef, useState } from "react";
import { gamesApi } from "../services/api";
import { fetchGames, fetchDeveloper, hasKey, RAWG_PLATFORMS, RAWG_GENRES } from "../services/rawg";
import GameModal from "../components/GameModal";
import GameDetailModal from "../components/GameDetailModal";
import GenreFilter from "../components/GenreFilter";
import { Search, Plus, Check, Star, EyeOff, SlidersHorizontal } from "lucide-react";

const ORDERS = [
  { v: "-added", l: "Most popular" },
  { v: "-rating", l: "Top rated" },
  { v: "-released", l: "Newest" },
  { v: "name", l: "Title A–Z" },
];
const ESRB = {
  everyone: "Everyone",
  "everyone-10-plus": "Everyone 10+",
  teen: "Teen",
  mature: "Mature 17+",
  "adults-only": "Adults Only 18+",
  "rating-pending": "Rating pending",
};

export default function GamesPage() {
  const [q, setQ] = useState("");
  const [hideMature, setHideMature] = useState(false);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ ordering: "-added", genres: [], platform: "" });
  const [showFilters, setShowFilters] = useState(false);
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [owned, setOwned] = useState(new Set());
  const [adding, setAdding] = useState(null);
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState("");
  const [detail, setDetail] = useState(null);
  const reqId = useRef(0);

  const [hidden, setHidden] = useState(() => {
    try { return JSON.parse(localStorage.getItem("gv_hidden_games")) || []; } catch { return []; }
  });
  const [showHidden, setShowHidden] = useState(false);

  const saveHidden = (list) => {
    setHidden(list);
    try { localStorage.setItem("gv_hidden_games", JSON.stringify(list)); } catch {}
  };
  const hideGame = (g) => saveHidden([...hidden, { id: g.rawgId, title: g.title }]);
  const unhideGame = (id) => saveHidden(hidden.filter((h) => h.id !== id));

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
    } catch (e) {
      console.error(e);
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

  const hiddenIds = new Set(hidden.map((h) => h.id));
  const visible = items.filter(
    (g) =>
      !hiddenIds.has(g.rawgId) &&
      !(hideMature && ["mature", "adults-only"].includes(g.esrb))
  );
  const activeCount =
    (filters.platform ? 1 : 0) + filters.genres.length + (filters.ordering !== "-added" ? 1 : 0);

  if (!hasKey) {
    return (
      <div className="max-w-xl mx-auto p-4 sm:p-6">
        <div className="rounded-2xl bg-panel p-5 sm:p-6 space-y-2">
          <h1 className="text-xl font-bold">Connect the game database</h1>
          <p className="text-sm text-muted">
            Get a free key at rawg.io/apidocs, then add this line to <code>frontend/.env</code> and restart{" "}
            <code>npm run dev</code>:
          </p>
          <pre className="rounded-lg bg-card p-3 text-sm overflow-x-auto">VITE_RAWG_KEY=your_key_here</pre>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1600px] mx-auto p-3 sm:p-4">
      <h1 className="text-xl sm:text-2xl font-bold mb-4">Games</h1>

      {/* Filter bar: search + "Filters" button on phones, everything inline from md up */}
      <div className="rounded-2xl bg-panel p-3 mb-4 space-y-2 md:space-y-0 md:flex md:flex-wrap md:items-center md:gap-2">
        <div className="flex gap-2 md:contents">
          <div className="relative flex-1 md:min-w-50">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              placeholder="Search 500,000+ games"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="w-full pl-9!"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters(!showFilters)}
            className="md:hidden flex items-center gap-1.5 px-3 rounded-lg text-sm bg-card border border-line"
          >
            <SlidersHorizontal size={15} /> Filters
            {activeCount > 0 && (
              <span className="grid place-items-center min-w-5 h-5 px-1 rounded-full bg-accent text-[11px] text-white">
                {activeCount}
              </span>
            )}
          </button>
        </div>

        <div className={`${showFilters ? "grid" : "hidden"} grid-cols-2 gap-2 md:contents`}>
          <select className="w-full md:w-auto" value={filters.platform} onChange={setF("platform")}>
            <option value="">All Platforms</option>
            {Object.keys(RAWG_PLATFORMS).map((p) => <option key={p}>{p}</option>)}
          </select>
          <GenreFilter
            className="order-last col-span-2 md:order-none md:col-span-1"
            options={Object.keys(RAWG_GENRES)}
            value={filters.genres}
            onChange={(v) => setFilters({ ...filters, genres: v })}
          />
          <select className="w-full md:w-auto" value={filters.ordering} onChange={setF("ordering")}>
            {ORDERS.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
          </select>
        </div>

        <div className="flex items-center justify-between gap-2 md:contents">
          <label className="flex items-center gap-2 text-sm text-muted cursor-pointer">
            <input
              type="checkbox"
              checked={hideMature}
              onChange={(e) => setHideMature(e.target.checked)}
              className="accent-accent"
            />
            Hide NSFW games
          </label>
          <button
            onClick={() => setShowHidden(!showHidden)}
            className="px-3 py-2 rounded-lg text-sm bg-card border border-line hover:bg-chip"
          >
            Hidden ({hidden.length})
          </button>
        </div>
      </div>

      {showHidden && (
        <div className="rounded-2xl bg-panel p-4 mb-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold">Hidden games</h2>
            {hidden.length > 0 && (
              <button onClick={() => saveHidden([])} className="text-sm text-muted hover:text-ink">
                Restore all
              </button>
            )}
          </div>
          {hidden.length === 0 ? (
            <p className="text-sm text-muted">You haven't hidden any games.</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {hidden.map((h) => (
                <li key={h.id} className="flex items-center gap-2 max-w-full rounded-lg bg-card border border-line pl-3 pr-1 py-1 text-sm">
                  <span className="truncate">{h.title}</span>
                  <button onClick={() => unhideGame(h.id)} className="shrink-0 px-2 py-1 rounded-md text-xs bg-chip hover:bg-line">
                    Restore
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {error && <p className="text-red-400 mb-4">{error}</p>}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
        {visible.map((g) => {
          const inLibrary = owned.has(g.title.toLowerCase());
          return (
            <article
              key={g.rawgId}
              onClick={() => setDetail(g)}
              className="relative rounded-xl bg-panel overflow-hidden flex flex-col cursor-pointer"
            >
              <button
                onClick={(e) => { e.stopPropagation(); hideGame(g); }}
                title="Hide this game"
                className="absolute top-2 right-2 z-10 p-2 rounded-full bg-black/60 hover:bg-black/80 text-white"
              >
                <EyeOff size={14} />
              </button>
              {g.cover_url ? (
                <img src={g.cover_url} alt={g.title} loading="lazy" className="w-full aspect-3/2 object-cover" />
              ) : (
                <div className="w-full aspect-3/2 grid place-items-center bg-linear-to-br from-accent/60 to-chip text-2xl font-bold">
                  {g.title.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="p-3 flex flex-col gap-1 flex-1">
                <h3 className="font-medium truncate" title={g.title}>{g.title}</h3>
                <span className={`text-[11px] ${["mature", "adults-only"].includes(g.esrb) ? "text-red-400" : "text-muted"}`}>
                  {ESRB[g.esrb] || "Not rated"}
                </span>
                <p className="text-xs text-muted line-clamp-2">
                  {g.release_year || "TBA"} · {g.genres.join(", ")}
                </p>
                <p className="text-xs text-muted flex flex-wrap items-center gap-1">
                  <Star size={12} className="fill-yellow-400 text-yellow-400" />
                  {g.rating ? g.rating.toFixed(2) : "—"}/5
                  {g.metacritic ? <span className="ml-2">Metacritic {g.metacritic}</span> : null}
                </p>
                <button
                  disabled={inLibrary || adding === g.rawgId}
                  onClick={(e) => { e.stopPropagation(); startAdd(g); }}
                  className={`mt-2 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-medium ${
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
        <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[90vw] rounded-lg bg-played border border-played-line px-4 py-2 text-sm">
          {toast}
        </div>
      )}

      {detail && (
        <GameDetailModal
          game={detail}
          onClose={() => setDetail(null)}
          footer={
            owned.has(detail.title.toLowerCase()) ? (
              <span className="text-sm text-muted">Already in your library</span>
            ) : (
              <button
                onClick={() => { const g = detail; setDetail(null); startAdd(g); }}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-linear-to-r from-accent to-accent-2"
              >
                Add to library
              </button>
            )
          }
        />
      )}
      {modal && <GameModal game={modal} isNew onClose={() => setModal(null)} onSave={save} />}
    </div>
  );
}