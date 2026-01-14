// ==========================
// IMPORT MODULES
// ==========================
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");

// ==========================
// LOAD ENV VARIABLES
// ==========================
dotenv.config();

// ==========================
// IMPORT ROUTES
// ==========================
const authRoutes = require("./routes/authRoutes");
const candidateRoutes = require("./routes/candidateRoutes");
const voteRoutes = require("./routes/voteRoutes");
const votingRoutes = require("./routes/votingRoutes");
const adminRoutes = require("./routes/adminRoutes");
const voterRoutes = require("./routes/voterRoutes");

// ==========================
// APP INIT
// ==========================
const app = express();

// ==========================
// MIDDLEWARE
// ==========================
app.use(
  cors({
    origin: "http://localhost:5173", // Vite default
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ==========================
// STATIC FILES (UPLOADS)
// ==========================
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ==========================
// API ROUTES
// ==========================
app.use("/api/auth", authRoutes);
app.use("/api/candidates", candidateRoutes);
app.use("/api/votes", voteRoutes);
app.use("/api/voting", votingRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/voters", voterRoutes);

// ✅ ADMIN BISA CRUD PEMILIH
app.use("/api/admin/voters", voterRoutes);

// ==========================
// HEALTH CHECK
// ==========================
app.get("/", (req, res) => {
  res.send("✅ API E-Voting running 🚀");
});

// ==========================
// 404 HANDLER
// ==========================
app.use((req, res) => {
  res.status(404).json({ message: "Endpoint tidak ditemukan" });
});

// ==========================
// START SERVER
// ==========================
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});
