const router = require("express").Router();
const db = require("../config/db");
const auth = require("../middleware/auth");

router.use(auth);

const STATUSES = ["Want to Play", "Currently Playing", "Completed", "Dropped"];
const toRating = (v) => {
  const r = parseFloat(v);
  return r > 0 ? Math.min(5, Math.round(r * 100) / 100) : null;
};
const clean = (b) => ({
  title: (b.title || "").trim(),
  rawg_id: Number(b.rawgId || b.rawg_id) || null,
  developer: b.developer || null,
  platform: b.platform,
 genre: (Array.isArray(b.genre) ? b.genre.join(", ") : b.genre || "").slice(0, 255),
  release_year: b.release_year ? Number(b.release_year) : null,
  cover_url: b.cover_url || null,
  status: STATUSES.includes(b.status) ? b.status : "Want to Play",
  hours_played: Number(b.hours_played) || 0,
 rating: toRating(b.rating),
  review: b.review || null,
});

// Dashboard stats (must stay above /:id routes)
router.get("/stats", async (req, res) => {
  try {
    const [[t]] = await db.query(
      `SELECT COUNT(*) total,
        COALESCE(SUM(status='Completed'),0) completed,
        COALESCE(SUM(status='Currently Playing'),0) playing,
        COALESCE(SUM(status='Want to Play'),0) wanted,
        COALESCE(SUM(status='Dropped'),0) dropped,
        COALESCE(SUM(hours_played),0) hours,
        ROUND(AVG(rating),1) avg_rating
       FROM games WHERE user_id=?`, [req.user.id]);
    const [genreRows] = await db.query("SELECT genre FROM games WHERE user_id=?", [req.user.id]);
    const counts = {};
    genreRows.forEach((r) =>
    r.genre.split(",").forEach((x) => {
    const k = x.trim();
    if (k) counts[k] = (counts[k] || 0) + 1;
  })
    );
    const byGenre = Object.entries(counts)
  .map(([name, count]) => ({ name, count }))
  .sort((a, b) => b.count - a.count);
    const [byPlatform] = await db.query(
      "SELECT platform name, COUNT(*) count FROM games WHERE user_id=? GROUP BY platform ORDER BY count DESC", [req.user.id]);
    res.json({ ...t, byGenre, byPlatform });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Server error." });
  }
});

// List the user's games (filtering is done in the frontend)
router.get("/", async (req, res) => {
  try {
    const [rows] = await db.query("SELECT * FROM games WHERE user_id=? ORDER BY created_at DESC", [req.user.id]);
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Server error." });
  }
});

router.post("/", async (req, res) => {
  try {
    const g = clean(req.body);
    if (!g.title || !g.platform || !g.genre)
      return res.status(400).json({ message: "Title, platform and genre are required." });
    const [r] = await db.query(
  `INSERT INTO games (user_id,title,developer,platform,genre,release_year,cover_url,status,hours_played,rating,review,rawg_id)
   VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
  [req.user.id, g.title, g.developer, g.platform, g.genre, g.release_year, g.cover_url, g.status, g.hours_played, g.rating, g.review, g.rawg_id]);
    const [[row]] = await db.query("SELECT * FROM games WHERE id=?", [r.insertId]);
    res.status(201).json(row);
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Server error." });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const g = clean(req.body);
    if (!g.title || !g.platform || !g.genre)
      return res.status(400).json({ message: "Title, platform and genre are required." });
    const [r] = await db.query(
  `UPDATE games SET title=?,developer=?,platform=?,genre=?,release_year=?,cover_url=?,status=?,hours_played=?,rating=?,review=?,rawg_id=COALESCE(?, rawg_id)
   WHERE id=? AND user_id=?`,
  [g.title, g.developer, g.platform, g.genre, g.release_year, g.cover_url, g.status, g.hours_played, g.rating, g.review, g.rawg_id, req.params.id, req.user.id]);
    if (!r.affectedRows) return res.status(404).json({ message: "Game not found." });
    const [[row]] = await db.query("SELECT * FROM games WHERE id=?", [req.params.id]);
    res.json(row);
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Server error." });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const [r] = await db.query("DELETE FROM games WHERE id=? AND user_id=?", [req.params.id, req.user.id]);
    if (!r.affectedRows) return res.status(404).json({ message: "Game not found." });
    res.json({ message: "Game removed." });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Server error." });
  }
});

module.exports = router;