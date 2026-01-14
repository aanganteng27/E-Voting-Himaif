const express = require("express");
const router = express.Router();
const sequelize = require("../db");
const bcrypt = require("bcryptjs");
const { verifyToken, isAdmin } = require("../middleware/authMiddleware");

// ============================
// GET /api/admin/stats
// ============================
router.get("/stats", verifyToken, isAdmin, async (req, res) => {
  try {
    const [studentsRows] = await sequelize.query(
      "SELECT COUNT(*) AS totalStudents FROM users WHERE role = 'user'"
    );

    const [candidateRows] = await sequelize.query(
      "SELECT COUNT(*) AS totalCandidates FROM candidate"
    );

    const [votedRows] = await sequelize.query(
      "SELECT COUNT(DISTINCT user_id) AS voted FROM votes"
    );

    const totalStudents = studentsRows[0]?.totalStudents || 0;
    const totalCandidates = candidateRows[0]?.totalCandidates || 0;
    const voted = votedRows[0]?.voted || 0;
    const notVoted = totalStudents - voted;

    res.json({ totalStudents, totalCandidates, voted, notVoted });
  } catch (err) {
    console.error("Admin stats error:", err);
    res.status(500).json({ message: "Gagal mengambil statistik admin" });
  }
});

// ============================
// GET /api/admin/voters
// ============================
router.get("/voters", verifyToken, isAdmin, async (req, res) => {
  try {
    const [rows] = await sequelize.query(`
      SELECT 
        u.id,
        u.nim,
        u.name,
        u.hasVoted,
        u.created_at,
        c.name AS candidate_name
      FROM users u
      LEFT JOIN votes v ON v.user_id = u.id
      LEFT JOIN candidate c ON c.id = v.candidate_id
      WHERE u.role = 'user'
      ORDER BY u.id ASC
    `);

    res.json(rows);
  } catch (err) {
    console.error("Gagal fetch pemilih:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ============================
// POST /api/admin/voters
// Tambah pemilih langsung ke tabel users
// ============================
router.post("/voters", verifyToken, isAdmin, async (req, res) => {
  try {
    const { nim, name, password } = req.body;
    if (!nim || !name || !password) {
      return res.status(400).json({ message: "Semua field wajib diisi" });
    }

    // Cek apakah NIM sudah ada
    const [existing] = await sequelize.query(
      "SELECT id FROM users WHERE nim = ?",
      { replacements: [nim] }
    );
    if (existing.length > 0) {
      return res.status(400).json({ message: "NIM sudah terdaftar" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await sequelize.query(
      `INSERT INTO users (nim, name, password, role, hasVoted, created_at)
       VALUES (?, ?, ?, 'user', 0, NOW())`,
      { replacements: [nim, name, hashedPassword] }
    );

    res.json({ message: "Pemilih berhasil ditambahkan", userId: result.insertId });
  } catch (err) {
    console.error("Gagal menambahkan pemilih:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// ============================
// DELETE /api/admin/voters/:id
// ============================
router.delete("/voters/:id", verifyToken, isAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    // Hapus votes dulu biar konsisten
    await sequelize.query("DELETE FROM votes WHERE user_id = ?", { replacements: [id] });
    await sequelize.query("DELETE FROM users WHERE id = ?", { replacements: [id] });

    res.json({ message: "Pemilih berhasil dihapus" });
  } catch (err) {
    console.error("Gagal hapus pemilih:", err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
