import { useEffect, useState } from "react";
import { X, Star, ExternalLink } from "lucide-react";
import { fetchGameDetails, fetchScreenshots, findByTitle } from "../services/rawg";
import { STATUS_COLOR } from "./GameCard";

const ESRB = {
  everyone: "Everyone",
  "everyone-10-plus": "Everyone 10+",
  teen: "Teen",
  mature: "Mature 17+",
  "adults-only": "Adults Only 18+",
  "rating-pending": "Rating pending",
};

function Fact({ label, children }) {
  if (!children || (Array.isArray(children) && children.length === 0)) return null;
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

function Chips({ items }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((t) => (
        <span key={t} className="px-2 py-0.5 rounded-md bg-chip text-xs">{t}</span>
      ))}
    </div>
  );
}

export default function GameDetailModal({ game, footer, onClose }) {
  const [d, setD] = useState(null);
  const [shots, setShots] = useState([]);
  const [state, setState] = useState("loading"); // loading | ready | none | error
  const mine = game.id !== undefined; // true for games in your library

  useEffect(() => {
    let alive = true;
    (async () => {
      setState("loading");
      try {
        const id = game.rawgId || game.rawg_id || (await findByTitle(game.title));
        if (!id) { if (alive) setState("none"); return; }
        const [details, images] = await Promise.all([
          fetchGameDetails(id),
          fetchScreenshots(id).catch(() => []),
        ]);
        if (!alive) return;
        setD(details);
        setShots(images.slice(0, 6));
        setState("ready");
      } catch {
        if (alive) setState("error");
      }
    })();
    return () => { alive = false; };
  }, [game]);

  const cover = d?.background_image || game.cover_url;
  const { description, ...rawRest } = d || {};

  return (
    <div className="fixed inset-0 z-40 grid place-items-center bg-black/70 p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl bg-panel border border-line"
      >
        <div className="relative">
          {cover ? (
            <img src={cover} alt="" className="w-full h-56 object-cover" />
          ) : (
            <div className="w-full h-32 bg-linear-to-br from-accent/60 to-chip" />
          )}
          <div className="absolute inset-0 bg-linear-to-t from-panel via-panel/30 to-transparent" />
          <button onClick={onClose} className="absolute top-3 right-3 p-2 rounded-full bg-black/60 hover:bg-black/80">
            <X size={18} />
          </button>
          <div className="absolute bottom-3 left-5 right-5">
            <h2 className="text-2xl font-bold">{game.title}</h2>
            <p className="text-sm text-muted">
              {d?.released || game.release_year || "TBA"}
              {d?.esrb_rating ? ` · ${ESRB[d.esrb_rating.slug] || d.esrb_rating.name}` : ""}
            </p>
          </div>
        </div>

        <div className="p-5 space-y-5">
          {/* Your own data, for library games */}
          {mine && (
            <section className="rounded-xl bg-card border border-line p-4 space-y-2">
              <div className="flex flex-wrap items-center gap-4 text-sm">
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: STATUS_COLOR[game.status] }} />
                  {game.status}
                </span>
                <span>{Number(game.hours_played)} hrs played</span>
                <span>{game.platform}</span>
                {game.rating ? (
                  <span className="flex items-center gap-1">
                    <Star size={14} className="fill-yellow-400 text-yellow-400" /> {Number(game.rating)}/5 (your rating)
                  </span>
                ) : null}
              </div>
              {game.review && <p className="text-sm text-muted whitespace-pre-line">{game.review}</p>}
            </section>
          )}

          {state === "loading" && <p className="text-muted">Loading details…</p>}
          {state === "error" && <p className="text-red-400">Could not load details from RAWG.</p>}
          {state === "none" && (
            <p className="text-muted">No matching entry in the game database, so only your own details are shown.</p>
          )}

          {state === "ready" && (
            <>
              <section>
                <h3 className="font-semibold mb-2">About</h3>
                {d.description_raw ? (
                  d.description_raw.split(/\n+/).map((p, i) => (
                    <p key={i} className="text-sm text-muted mb-2 leading-relaxed">{p}</p>
                  ))
                ) : (
                  <p className="text-sm text-muted">No description available.</p>
                )}
              </section>

              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <Fact label="Developers">{d.developers?.map((x) => x.name).join(", ")}</Fact>
                <Fact label="Publishers">{d.publishers?.map((x) => x.name).join(", ")}</Fact>
                <Fact label="Genres">{d.genres?.map((x) => x.name).join(", ")}</Fact>
                <Fact label="Metacritic">{d.metacritic}</Fact>
                <Fact label="RAWG rating">
                  {d.rating ? `${d.rating.toFixed(2)} / ${d.rating_top} (${d.ratings_count} ratings)` : null}
                </Fact>
                <Fact label="Average playtime">{d.playtime ? `${d.playtime} hrs` : null}</Fact>
                <Fact label="Achievements">{d.achievements_count || null}</Fact>
                <Fact label="Last updated">{d.updated?.slice(0, 10)}</Fact>
                <Fact label="Website">
                  {d.website ? (
                    <a href={d.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline">
                      Open <ExternalLink size={12} />
                    </a>
                  ) : null}
                </Fact>
                <Fact label="Reddit">
                  {d.reddit_url ? (
                    <a href={d.reddit_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline">
                      {d.reddit_name || "Open"} <ExternalLink size={12} />
                    </a>
                  ) : null}
                </Fact>
              </dl>

              {d.platforms?.length > 0 && (
                <section>
                  <h3 className="font-semibold mb-2">Platforms</h3>
                  <Chips items={d.platforms.map((p) => p.platform.name)} />
                </section>
              )}

              {d.tags?.length > 0 && (
                <section>
                  <h3 className="font-semibold mb-2">Tags</h3>
                  <Chips items={d.tags.slice(0, 20).map((t) => t.name)} />
                </section>
              )}

              {d.ratings?.length > 0 && (
                <section>
                  <h3 className="font-semibold mb-2">How players rated it</h3>
                  <ul className="space-y-2">
                    {d.ratings.map((r) => (
                      <li key={r.id} className="text-sm">
                        <div className="flex justify-between mb-1">
                          <span className="capitalize">{r.title}</span>
                          <span className="text-muted">{r.percent}% ({r.count})</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-chip overflow-hidden">
                          <div className="h-full bg-linear-to-r from-accent to-accent-2" style={{ width: `${r.percent}%` }} />
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {d.stores?.some((s) => s.url) && (
                <section>
                  <h3 className="font-semibold mb-2">Where to buy</h3>
                  <div className="flex flex-wrap gap-2">
                    {d.stores.filter((s) => s.url).map((s) => (
                      <a
                        key={s.id}
                        href={s.url}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-1.5 rounded-lg bg-chip hover:bg-line text-sm inline-flex items-center gap-1"
                      >
                        {s.store.name} <ExternalLink size={12} />
                      </a>
                    ))}
                  </div>
                </section>
              )}

              {shots.length > 0 && (
                <section>
                  <h3 className="font-semibold mb-2">Screenshots</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {shots.map((s) => (
                      <a key={s} href={s} target="_blank" rel="noreferrer">
                        <img src={s} alt="" loading="lazy" className="w-full aspect-video object-cover rounded-lg" />
                      </a>
                    ))}
                  </div>
                </section>
              )}

              <details className="rounded-xl bg-card border border-line p-3">
                <summary className="cursor-pointer text-sm font-medium">Raw API data (everything RAWG sends)</summary>
                <pre className="mt-3 max-h-80 overflow-auto text-xs text-muted whitespace-pre-wrap">
                  {JSON.stringify(rawRest, null, 2)}
                </pre>
              </details>

              <p className="text-xs text-muted">
                Data from <a href="https://rawg.io" target="_blank" rel="noreferrer" className="underline">RAWG</a>
              </p>
            </>
          )}

          {footer && <div className="flex justify-end gap-2 pt-2 border-t border-line">{footer}</div>}
        </div>
      </div>
    </div>
  );
}