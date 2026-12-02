const BASE = "https://api.rawg.io/api";
const KEY = import.meta.env.VITE_RAWG_KEY;
export const hasKey = Boolean(KEY);

// Our platform labels -> RAWG platform ids
export const RAWG_PLATFORMS = {
  PC: "4",
  "PlayStation 5": "187",
  "PlayStation 4": "18",
  "Xbox Series X|S": "186",
  "Xbox One": "1",
  "Nintendo Switch": "7",
  Mobile: "3,21",
};

// Our genre labels -> RAWG genre slugs ("tag:" means a RAWG tag, not a genre)
export const RAWG_GENRES = {
  Action: "action",
  Adventure: "adventure",
  RPG: "role-playing-games-rpg",
  Platformer: "platformer",
  Shooter: "shooter",
  Puzzle: "puzzle",
  Racing: "racing",
  Sports: "sports",
  Strategy: "strategy",
  Simulation: "simulation",
  Fighting: "fighting",
  Horror: "tag:horror",
  Indie: "indie",
  Arcade: "arcade",
  Casual: "casual",
  Family: "family",
  "Massively Multiplayer": "massively-multiplayer",
  Card: "card",
  "Board Games": "board-games",
  Educational: "educational",
};

const mapGenres = (genres = [], tags = []) => {
  const out = [];
  for (const g of genres) {
    const label = g.slug === "role-playing-games-rpg" ? "RPG" : g.name;
    if (RAWG_GENRES[label] && !out.includes(label)) out.push(label);
  }
  if (tags.some((t) => t.slug === "horror") && !out.includes("Horror")) out.push("Horror");
  return out.length ? out : ["Other"];
};

const mapPlatform = (name) => {
  if (name === "Xbox Series S/X") return "Xbox Series X|S";
  if (["iOS", "Android"].includes(name)) return "Mobile";
  if (["PC", "PlayStation 5", "PlayStation 4", "Xbox One", "Nintendo Switch"].includes(name)) return name;
  return null;
};

// Smaller cover image from RAWG's image resizer
const smallCover = (url) => (url ? url.replace("/media/games/", "/media/crop/600/400/games/") : "");

const toGame = (r) => {
  const genres = mapGenres(r.genres, r.tags);
  return {
    rawgId: r.id,
    title: r.name,
    release_year: r.released ? Number(r.released.slice(0, 4)) : "",
    cover_url: smallCover(r.background_image),
    genres,
    genre: genres.join(", "),
    platforms: [...new Set((r.platforms || []).map((p) => mapPlatform(p.platform.name)).filter(Boolean))],
    rating: r.rating,
    metacritic: r.metacritic,
    esrb: r.esrb_rating?.slug || null,
  };
};

export async function fetchGames({ search = "", page = 1, ordering = "-added", genre = [], platform = "" }) {
  const p = new URLSearchParams({ key: KEY, page, page_size: 24, ordering });
  if (search) p.set("search", search);
 if (genres.length) {
  const slugs = genres.map((g) => RAWG_GENRES[g]).filter((v) => !v.startsWith("tag:"));
  const tags = genres.map((g) => RAWG_GENRES[g]).filter((v) => v.startsWith("tag:")).map((v) => v.slice(4));
  if (slugs.length) p.set("genres", slugs.join(","));
  if (tags.length) p.set("tags", tags.join(","));
}
  if (platform) p.set("platforms", RAWG_PLATFORMS[platform]);
  const res = await fetch(`${BASE}/games?${p}`);
  if (!res.ok) throw new Error("RAWG request failed");
  const data = await res.json();
  return { results: data.results.map(toGame), hasMore: Boolean(data.next) };
}

export async function fetchDeveloper(id) {
  try {
    const res = await fetch(`${BASE}/games/${id}?key=${KEY}`);
    const data = await res.json();
    return data.developers?.[0]?.name || "";
  } catch {
    return "";
  }
}