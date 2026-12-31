const dns = require('node:dns');

dns.setServers(['8.8.8.8', '8.8.4.4']);
require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const { rateLimit } = require("express-rate-limit");
const path = require("path");


const required = ["MONGODB_URI", "JWT_SECRET", "CLIENT_URL"];
for (const key of required) {
  if (!process.env[key]) throw new Error(`Missing required environment variable: ${key}`);
}
if (process.env.JWT_SECRET.length < 32) throw new Error("JWT_SECRET must be at least 32 characters.");

const app = express();
app.disable("x-powered-by");
app.use(cors({ origin: process.env.CLIENT_URL.split(",").map((item) => item.trim()), credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.get("/", (_req, res) => res.send("Restaurant Management API is running."));
app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 100, standardHeaders: true, legacyHeaders: false }));
app.use("/api/auth", require("./routes/auth"));
app.use("/api/restaurants", require("./routes/restaurants"));
app.use("/api/foods", require("./routes/foods"));
app.use("/api/customers", require("./routes/customers"));
app.use("/api/orders", require("./routes/orders"));
app.use("/api/reservations", require("./routes/reservations"));
app.use("/api/roles", require("./routes/roles"));

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: "An unexpected server error occurred." });
});



const port = Number(process.env.PORT || 5001);

async function start() {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      dbName: process.env.DB_NAME || "restaurant_management"
    });

    console.log("MongoDB connected successfully");
    console.log("Database:", mongoose.connection.name);

    app.listen(port, () => {
      console.log(
        `Restaurant Management API running at http://localhost:${port}`
      );
    });
  } catch (error) {
    console.error("Database connection failed:", error.message);
    process.exit(1);
  }
}

start();









