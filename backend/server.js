require("dotenv").config();
const express = require("express");
const cors = require("cors");

const app = express();
const allowed = (process.env.CLIENT_URL || "http://localhost:5173").split(",").map((s) => s.trim());

app.use(cors({ origin: allowed }));
app.use(express.json());

app.get("/", (req, res) => res.json({ ok: true, name: "GameVault API" }));
app.use("/api/auth", require("./routes/auth"));
app.use("/api/games", require("./routes/games"));

app.listen(process.env.PORT || 5000, () =>
  console.log(`GameVault API running on port ${process.env.PORT || 5000}`)
);