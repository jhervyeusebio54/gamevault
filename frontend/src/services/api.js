// MOCK API: no backend needed. Data lives in the browser's localStorage.
const seed = [
  { id: 1, title: "God of War", developer: "Sony Interactive Entertainment", platform: "PlayStation 4", genre: "Action", release_year: 2018, cover_url: "", status: "Completed", hours_played: 59.3, rating: 10, review: "A masterpiece." },
  { id: 2, title: "bjbvbv", developer: "jj", platform: "ps", genre: "Action", release_year: 2018, cover_url: "", status: "Completed", hours_played:0, rating: 0, review: "A masterpiece." },
];

let store = [...seed];
const read = () => store;
const write = (games) => { store = games; };
const ok = (data) => Promise.resolve({ data });

const normalize = (d) => ({
  ...d,
  release_year: d.release_year ? Number(d.release_year) : null,
  hours_played: Number(d.hours_played) || 0,
  rating: d.rating ? Number(d.rating) : null,
});

export const authApi = {
  login: (d) =>
    ok({ token: "mock-token", user: { id: 1, username: (d.email || "player").split("@")[0] } }),
  register: (d) =>
    ok({ token: "mock-token", user: { id: 1, username: d.username || "player" } }),
};

export const gamesApi = {
  list: () => ok([...read()].reverse()),

  stats: () => {
    const g = read();
    const count = (key) => {
      const m = {};
      g.forEach((x) => (m[x[key]] = (m[x[key]] || 0) + 1));
      return Object.entries(m)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count);
    };
    const rated = g.filter((x) => x.rating);
    return ok({
      total: g.length,
      completed: g.filter((x) => x.status === "Completed").length,
      playing: g.filter((x) => x.status === "Currently Playing").length,
      wanted: g.filter((x) => x.status === "Want to Play").length,
      dropped: g.filter((x) => x.status === "Dropped").length,
      hours: g.reduce((s, x) => s + Number(x.hours_played || 0), 0),
      avg_rating: rated.length
        ? (rated.reduce((s, x) => s + x.rating, 0) / rated.length).toFixed(1)
        : null,
      byGenre: count("genre"),
      byPlatform: count("platform"),
    });
  },

  create: (d) => {
    const games = read();
    const game = { ...normalize(d), id: Date.now() };
    write([...games, game]);
    return ok(game);
  },

  update: (id, d) => {
    const games = read().map((g) => (g.id === id ? { ...g, ...normalize(d), id } : g));
    write(games);
    return ok(games.find((g) => g.id === id));
  },

  remove: (id) => {
    write(read().filter((g) => g.id !== id));
    return ok({ message: "Game removed." });
  },
};

export default {};