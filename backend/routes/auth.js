const router = require("express").Router();
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const db = require("../config/db");

const sign = (u) =>
  jwt.sign({ id: u.id, username: u.username }, process.env.JWT_SECRET, { expiresIn: "7d" });

router.post("/register", async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password)
      return res.status(400).json({ message: "All fields are required." });
    const [exists] = await db.query("SELECT id FROM users WHERE email=? OR username=?", [email, username]);
    if (exists.length) return res.status(409).json({ message: "Username or email already in use." });
    const hash = await bcrypt.hash(password, 10);
    const [r] = await db.query("INSERT INTO users (username,email,password) VALUES (?,?,?)", [username, email, hash]);
    const user = { id: r.insertId, username };
    res.status(201).json({ token: sign(user), user });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Server error." });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const [rows] = await db.query("SELECT * FROM users WHERE email=?", [email]);
    if (!rows.length || !(await bcrypt.compare(password, rows[0].password)))
      return res.status(401).json({ message: "Incorrect email or password." });
    const user = { id: rows[0].id, username: rows[0].username };
    res.json({ token: sign(user), user });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Server error." });
  }
});

module.exports = router;
