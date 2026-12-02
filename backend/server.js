require("dotenv").config();
const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

app.use("/api/auth", require("./routes/auth"));
app.use("/api/games", require("./routes/games"));

app.listen(process.env.PORT || 5000, () =>
  console.log(`GameVault API running on port ${process.env.PORT || 5000}`)
);
