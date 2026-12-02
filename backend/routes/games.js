const router = require("express").Router();
const db = require("../config/db");
const auth = require("../middleware/auth");

router.use(auth);

const STATUSES = ["Want to Play", "Currently Playing", "Completed", "Dropped"];
const clean = (b) => ({
  title: (b.title || "").trim(),
  developer: b.developer || null,
  platform: b.platform,
  genre: b.genre,
  release_year: b.release_year ? Number(b.release_year) : null,
  cover_url: b.cover_url || null,
  status: STATUSES.includes(b.status) ? b.status : "Want to Play",
  hours_played: Number(b.hours_played) || 0,
  rating: b.rating ? Math.min(10, Math.max(1, Number(b.rating))) : null,
  review: b.review || null,
});

// Dashboard stats (must be before /:id)
router.get("/stats", async (req, res) => {
  const [[t]] = await db.query(
    `SELECT COUNT(*) total,
      COALESCE(SUM(status='Completed'),0) completed,
      COALESCE(SUM(status='Currently Playing'),0) playing,
      COALESCE(SUM(status='Want to Play'),0) wanted,
      COALESCE(SUM(status='Dropped'),0) dropped,
      COALESCE(SUM(hours_played),0) hours,
      ROUND(AVG(rating),1) avg_rating
     FROM games WHERE user_id=?`, [req.user.id]);
  const [byGenre] = await db.query(
    "SELECT genre name, COUNT(*) count FROM games WHERE user_id=? GROUP BY genre ORDER BY count DESC", [req.user.id]);
  const [byPlatform] = await db.query(
    "SELECT platform name, COUNT(*) count FROM games WHERE user_id=? GROUP BY platform ORDER BY count DESC", [req.user.id]);
  res.json({ ...t, byGenre, byPlatform });
});

// List with optional filters
router.get("/", async (req, res) => {
  const { status, genre, platform, year, q, sort } = req.query;
  let sql = "SELECT * FROM games WHERE user_id=?";
  const p = [req.user.id];
  if (status) { sql += " AND status=?"; p.push(status); }
  if (genre) { sql += " AND genre=?"; p.push(genre); }
  if (platform) { sql += " AND platform=?"; p.push(platform); }
  if (year) { sql += " AND release_year=?"; p.push(year); }
  if (q) { sql += " AND title LIKE ?"; p.push(`%${q}%`); }
  const order = { title: "title ASC", hours: "hours_played DESC", rating: "rating DESC", year: "release_year DESC" };
  sql += ` ORDER BY ${order[sort] || "created_at DESC"}`;
  const [rows] = await db.query(sql, p);
  res.json(rows);
});

router.post("/", async (req, res) => {
  const g = clean(req.body);
  if (!g.title || !g.platform || !g.genre)
    return res.status(400).json({ message: "Title, platform and genre are required." });
  const [r] = await db.query(
    `INSERT INTO games (user_id,title,developer,platform,genre,release_year,cover_url,status,hours_played,rating,review)
     VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
    [req.user.id, g.title, g.developer, g.platform, g.genre, g.release_year, g.cover_url, g.status, g.hours_played, g.rating, g.review]);
  const [[row]] = await db.query("SELECT * FROM games WHERE id=?", [r.insertId]);
  res.status(201).json(row);
});

router.put("/:id", async (req, res) => {
  const g = clean(req.body);
  if (!g.title || !g.platform || !g.genre)
    return res.status(400).json({ message: "Title, platform and genre are required." });
  const [r] = await db.query(
    `UPDATE games SET title=?,developer=?,platform=?,genre=?,release_year=?,cover_url=?,status=?,hours_played=?,rating=?,review=?
     WHERE id=? AND user_id=?`,
    [g.title, g.developer, g.platform, g.genre, g.release_year, g.cover_url, g.status, g.hours_played, g.rating, g.review, req.params.id, req.user.id]);
  if (!r.affectedRows) return res.status(404).json({ message: "Game not found." });
  const [[row]] = await db.query("SELECT * FROM games WHERE id=?", [req.params.id]);
  res.json(row);
});

router.delete("/:id", async (req, res) => {
  const [r] = await db.query("DELETE FROM games WHERE id=? AND user_id=?", [req.params.id, req.user.id]);
  if (!r.affectedRows) return res.status(404).json({ message: "Game not found." });
  res.json({ message: "Game removed." });
});

module.exports = router;
