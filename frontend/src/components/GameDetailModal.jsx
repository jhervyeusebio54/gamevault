import { useEffect, useState } from "react";
import { X, Star, ExternalLink, ArrowLeft } from "lucide-react";
import {
  fetchGameDetails, fetchScreenshots, findByTitle,
  fetchMovies, fetchAchievements, fetchSeries, fetchAdditions, fetchTeam, fetchReddit,
} from "../services/rawg";
import { STATUS_COLOR } from "./GameCard";

const ESRB = {
  everyone: "Everyone",
  "everyone-10-plus": "Everyone 10+",
  teen: "Teen",
  mature: "Mature 17+",
  "adults-only": "Adults Only 18+",
  "rating-pending": "Rating pending",
};

const safe = (u) => (u && /^https?:\/\//i.test(u) ? u : undefined);
const plain = (s = "") => s.replace(/<[^>]*>/g, "").slice(0, 200);
const crop = (u) => (u ? u.replace("/media/games/", "/media/crop/600/400/games/") : "");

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

// A collapsible section that only calls RAWG the first time it is opened
function Lazy({ title, load, render }) {
  const [state, setState] = useState("idle"); // idle | loading | done | error
  const [data, setData] = useState([]);

  const onToggle = async (e) => {
    const open = e.currentTarget.open;
    if (!open || state !== "idle") return;
    setState("loading");
    try {
      setData(await load());
      setState("done");
    } catch {
      setState("error");
    }
  };

  return (
    <details onToggle={onToggle} className="rounded-xl bg-card border border-line p-3">
      <summary className="cursor-pointer text-sm font-medium">{title}</summary>
      <div className="mt-3">
        {state === "loading" && <p className="text-sm text-muted">Loading…</p>}
        {state === "error" && (
          <p className="text-sm text-red-400">
            Could not load this from RAWG. It may not be available on the free plan.
          </p>
        )}
        {state === "done" &&
          (data.length === 0 ? (
            <p className="text-sm text-muted">Nothing found for this game.</p>
          ) : (
            render(data)
          ))}
      </div>
    </details>
  );
}

function GameList({ items, onPick }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
      {items.map((r) => (
        <button
          key={r.id}
          onClick={() => onPick(r)}
          className="text-left rounded-lg overflow-hidden bg-chip hover:bg-line"
        >
          {r.background_image ? (
            <img src={crop(r.background_image)} alt="" loading="lazy" className="w-full aspect-video object-cover" />
          ) : (
            <div className="w-full aspect-video bg-panel" />
          )}
          <div className="p-2">
            <div className="text-sm truncate" title={r.name}>{r.name}</div>
            <div className="text-xs text-muted">{r.released?.slice(0, 4) || "TBA"}</div>
          </div>
        </button>
      ))}
    </div>
  );
}

export default function GameDetailModal({ game, footer, onClose }) {
  // stack lets you open a related game (series, DLC) and go back
  const [stack, setStack] = useState([game]);
  const current = stack[stack.length - 1];
  const mine = stack.length === 1 && game.id !== undefined; // a game from your library

  const [d, setD] = useState(null);
  const [shots, setShots] = useState([]);
  const [state, setState] = useState("loading"); // loading | ready | none | error

  useEffect(() => {
    let alive = true;
    (async () => {
      setState("loading");
      setD(null);
      setShots([]);
      try {
        const id = current.rawgId || current.rawg_id || (await findByTitle(current.title));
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
  }, [current]);

  const openRelated = (r) =>
    setStack([...stack, { title: r.name, rawgId: r.id, cover_url: crop(r.background_image), release_year: r.released?.slice(0, 4) }]);

  const cover = d?.background_image || current.cover_url;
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
          {stack.length > 1 && (
            <button
              onClick={() => setStack(stack.slice(0, -1))}
              className="absolute top-3 left-3 flex items-center gap-1 px-3 py-1.5 rounded-full bg-black/60 hover:bg-black/80 text-sm"
            >
              <ArrowLeft size={14} /> Back to {stack[stack.length - 2].title}
            </button>
          )}
          <div className="absolute bottom-3 left-5 right-5">
            <h2 className="text-2xl font-bold">{current.title}</h2>
            <p className="text-sm text-muted">
              {d?.released || current.release_year || "TBA"}
              {d?.esrb_rating ? ` · ${ESRB[d.esrb_rating.slug] || d.esrb_rating.name}` : ""}
            </p>
          </div>
        </div>

        <div className="p-5 space-y-5">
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
                  {safe(d.website) ? (
                    <a href={safe(d.website)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline">
                      Open <ExternalLink size={12} />
                    </a>
                  ) : null}
                </Fact>
                <Fact label="Reddit">
                  {safe(d.reddit_url) ? (
                    <a href={safe(d.reddit_url)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline">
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

              {d.stores?.some((s) => safe(s.url)) && (
                <section>
                  <h3 className="font-semibold mb-2">Where to buy</h3>
                  <div className="flex flex-wrap gap-2">
                    {d.stores.filter((s) => safe(s.url)).map((s) => (
                      <a
                        key={s.id}
                        href={safe(s.url)}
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

              {/* More from RAWG: each section loads only when opened */}
              <section className="space-y-2" key={d.id}>
                <h3 className="font-semibold">More about this game</h3>

                <Lazy
                  title="Trailers"
                  load={() => fetchMovies(d.id)}
                  render={(items) => (
                    <div className="grid sm:grid-cols-2 gap-3">
                      {items.map((m) => (
                        <div key={m.id}>
                          <video
                            controls
                            preload="none"
                            poster={m.preview}
                            src={m.data?.max || m.data?.["480"]}
                            className="w-full rounded-lg bg-black"
                          />
                          <p className="text-xs text-muted mt-1">{m.name}</p>
                        </div>
                      ))}
                    </div>
                  )}
                />

                <Lazy
                  title={`Achievements${d.achievements_count ? ` (${d.achievements_count})` : ""}`}
                  load={() => fetchAchievements(d.id)}
                  render={(items) => (
                    <>
                      <ul className="grid sm:grid-cols-2 gap-2">
                        {items.map((a) => (
                          <li key={a.id} className="flex gap-3 rounded-lg bg-chip p-2">
                            {a.image && (
                              <img src={a.image} alt="" loading="lazy" className="w-12 h-12 rounded-md object-cover shrink-0" />
                            )}
                            <div className="min-w-0">
                              <div className="text-sm font-medium">{a.name}</div>
                              <div className="text-xs text-muted">{a.description}</div>
                              <div className="text-xs text-muted mt-0.5">{a.percent}% of players</div>
                            </div>
                          </li>
                        ))}
                      </ul>
                      {d.achievements_count > items.length && (
                        <p className="text-xs text-muted mt-2">
                          Showing the first {items.length} of {d.achievements_count}.
                        </p>
                      )}
                    </>
                  )}
                />

                <Lazy
                  title="Other games in the series"
                  load={() => fetchSeries(d.id)}
                  render={(items) => <GameList items={items} onPick={openRelated} />}
                />

                <Lazy
                  title="DLC and editions"
                  load={() => fetchAdditions(d.id)}
                  render={(items) => <GameList items={items} onPick={openRelated} />}
                />

                <Lazy
                  title="Development team"
                  load={() => fetchTeam(d.id)}
                  render={(items) => (
                    <ul className="grid sm:grid-cols-2 gap-2">
                      {items.map((p) => (
                        <li key={p.id} className="flex items-center gap-3 rounded-lg bg-chip p-2">
                          {p.image ? (
                            <img src={p.image} alt="" loading="lazy" className="w-10 h-10 rounded-full object-cover" />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-panel" />
                          )}
                          <div className="min-w-0">
                            <div className="text-sm truncate">{p.name}</div>
                            <div className="text-xs text-muted truncate">
                              {p.positions?.map((x) => x.name).join(", ")}
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                />

                <Lazy
                  title="Reddit posts"
                  load={() => fetchReddit(d.id)}
                  render={(items) => (
                    <ul className="space-y-2">
                      {items.map((p) => (
                        <li key={p.id} className="rounded-lg bg-chip p-3">
                          <a href={safe(p.url)} target="_blank" rel="noreferrer" className="text-sm font-medium underline">
                            {p.name}
                          </a>
                          <div className="text-xs text-muted">
                            {p.username} · {p.created?.slice(0, 10)}
                          </div>
                          {p.text && <p className="text-xs text-muted mt-1">{plain(p.text)}</p>}
                        </li>
                      ))}
                    </ul>
                  )}
                />
              </section>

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

          {footer && stack.length === 1 && (
            <div className="flex justify-end gap-2 pt-2 border-t border-line">{footer}</div>
          )}
        </div>
      </div>
    </div>
  );
}