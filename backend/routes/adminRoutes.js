const express = require("express");
const router = express.Router();
const sequelize = require("../db"); // Pastikan path db benar
const bcrypt = require("bcryptjs");
const { verifyToken, isAdmin } = require("../middleware/authMiddleware");
const fs = require("fs"); // Tambahan untuk hapus file
const path = require("path"); // Tambahan untuk path folder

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

// ============================================================
// GET /api/admin/voters (DIGUNAKAN UNTUK TABEL KELOLA PEMILIH)
// ============================================================
router.get("/voters", verifyToken, isAdmin, async (req, res) => {
  try {
    const [rows] = await sequelize.query(`
      SELECT 
        u.id, 
        u.nim, 
        u.name, 
        u.isVerified, 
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

// ============================================================
// PUT /api/admin/voters/:id (LOGIC UPDATE DATA PEMILIH)
// ============================================================
router.put("/voters/:id", verifyToken, isAdmin, async (req, res) => {
  const { id } = req.params;
  const { nim, name, password } = req.body;

  try {
    // Cek apakah NIM sudah dipakai orang lain
    const [existing] = await sequelize.query(
      "SELECT id FROM users WHERE nim = ? AND id != ?",
      { replacements: [nim, id] }
    );
    
    if (existing.length > 0) {
      return res.status(400).json({ message: "NIM sudah terdaftar pada pengguna lain" });
    }

    if (password && password.trim() !== "") {
      // Jika password diisi (ingin ganti password)
      const hashedPassword = await bcrypt.hash(password, 10);
      await sequelize.query(
        "UPDATE users SET nim = ?, name = ?, password = ? WHERE id = ?",
        { replacements: [nim, name, hashedPassword, id] }
      );
    } else {
      // Jika password kosong (hanya ganti nama/NIM)
      await sequelize.query(
        "UPDATE users SET nim = ?, name = ? WHERE id = ?",
        { replacements: [nim, name, id] }
      );
    }

    res.json({ message: "Data pemilih berhasil diperbarui" });
  } catch (err) {
    console.error("Update error:", err);
    res.status(500).json({ message: "Gagal memperbarui data pemilih" });
  }
});

// ============================================================
// PATCH /api/admin/voters/verify/:id (FUNGSI SETUJUI AKUN)
// ============================================================
router.patch("/voters/verify/:id", verifyToken, isAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    await sequelize.query("UPDATE users SET isVerified = 1 WHERE id = ?", {
      replacements: [id],
    });
    res.json({ message: "Akun berhasil diaktifkan" });
  } catch (err) {
    console.error("Verify error:", err);
    res.status(500).json({ message: "Gagal memverifikasi akun" });
  }
});

// ============================
// POST /api/admin/voters
// ============================
router.post("/voters", verifyToken, isAdmin, async (req, res) => {
  try {
    const { nim, name, password } = req.body;
    if (!nim || !name || !password) return res.status(400).json({ message: "Field wajib diisi" });

    const [existing] = await sequelize.query("SELECT id FROM users WHERE nim = ?", { replacements: [nim] });
    if (existing.length > 0) return res.status(400).json({ message: "NIM sudah terdaftar" });

    const hashedPassword = await bcrypt.hash(password, 10);
    const [result] = await sequelize.query(
      `INSERT INTO users (nim, name, password, role, hasVoted, isVerified, created_at) VALUES (?, ?, ?, 'user', 0, 1, NOW())`,
      { replacements: [nim, name, hashedPassword] }
    );
    res.json({ message: "Pemilih berhasil ditambahkan", userId: result.insertId });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// ============================
// DELETE /api/admin/voters/:id
// ============================
router.delete("/voters/:id", verifyToken, isAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    await sequelize.query("DELETE FROM votes WHERE user_id = ?", { replacements: [id] });
    await sequelize.query("DELETE FROM users WHERE id = ?", { replacements: [id] });
    res.json({ message: "Pemilih berhasil dihapus" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// ==========================================================================
// POST /api/admin/archive-and-reset
// ==========================================================================
router.post("/archive-and-reset", verifyToken, isAdmin, async (req, res) => {
  const { title } = req.body; 
  const t = await sequelize.transaction();

  try {
    const [votersAudit] = await sequelize.query(`
      SELECT 
        u.nim, 
        u.name AS student_name, 
        c.name AS voted_for,
        v.candidate_id
      FROM users u
      JOIN votes v ON u.id = v.user_id
      JOIN candidate c ON v.candidate_id = c.id
      WHERE u.role = 'user' AND u.hasVoted = 1
    `, { transaction: t });

    const totalSuaraActual = votersAudit.length;
    const [candidates] = await sequelize.query("SELECT * FROM candidate", { transaction: t });

    const processedCandidates = candidates.map(c => {
      const realVotesCount = votersAudit.filter(v => v.candidate_id === c.id).length;
      const percentage = totalSuaraActual > 0 
        ? ((realVotesCount / totalSuaraActual) * 100).toFixed(1) 
        : "0.0";

      return {
        name: c.name,
        vice_name: c.vice, 
        total_votes: realVotesCount,
        percent: percentage
      };
    });

    const archiveData = {
      candidates: processedCandidates,
      voters: votersAudit
    };

    await sequelize.query(
      "INSERT INTO history_votings (title, total_voters, result_data, created_at) VALUES (?, ?, ?, NOW())",
      {
        replacements: [title, totalSuaraActual, JSON.stringify(archiveData)],
        transaction: t
      }
    );

    await sequelize.query(
      `UPDATE voting_status SET is_open = 0, voting_start = NULL, voting_end = NULL, mode = 'MANUAL' WHERE id = 1`,
      { transaction: t }
    );

    // --- LOGIC TAMBAHAN: BERSIHKAN SEMUA FOTO DI FOLDER UPLOADS ---
    const uploadsDir = path.join(__dirname, "../uploads");
    if (fs.existsSync(uploadsDir)) {
      const files = fs.readdirSync(uploadsDir);
      for (const file of files) {
        // Hapus file secara fisik
        try {
          fs.unlinkSync(path.join(uploadsDir, file));
        } catch (unlinkErr) {
          console.error(`Gagal menghapus file ${file}:`, unlinkErr);
        }
      }
    }
    // -------------------------------------------------------------

    await sequelize.query("DELETE FROM votes", { transaction: t });
    await sequelize.query("DELETE FROM candidate", { transaction: t });
    await sequelize.query("DELETE FROM users WHERE role = 'user'", { transaction: t });

    await t.commit();
    res.json({ message: "Sistem Berhasil Diarsipkan dengan Hitungan Real-time!" });
  } catch (err) {
    await t.rollback();
    console.error("Critical Reset Error:", err);
    res.status(500).json({ message: "Gagal memproses reset", error: err.message });
  }
});

// ============================
// GET /api/admin/history
// ============================
router.get("/history", verifyToken, isAdmin, async (req, res) => {
  try {
    const [rows] = await sequelize.query(
      "SELECT * FROM history_votings ORDER BY created_at DESC"
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: "Gagal mengambil data history" });
  }
});

// ============================
// DELETE /api/admin/history/:id
// ============================
router.delete("/history/:id", verifyToken, isAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    await sequelize.query("DELETE FROM history_votings WHERE id = ?", { replacements: [id] });
    res.json({ message: "History berhasil dihapus" });
  } catch (err) {
    res.status(500).json({ message: "Gagal menghapus history" });
  }
});

module.exports = router;