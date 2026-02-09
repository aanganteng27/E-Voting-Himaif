const express = require("express");
const router = express.Router();
const sequelize = require("../models/db");
const Vote = require("../models/Vote");
const { verifyToken } = require("../middleware/authMiddleware");

// ======================
// POST /api/votes
// User melakukan voting (JWT)
// ======================
router.post("/", verifyToken, async (req, res) => {
  const transaction = await sequelize.transaction();

  try {
    const { candidateId } = req.body;
    const userId = req.user.id;

    // VALIDASI USER
    const [userRows] = await sequelize.query(
      "SELECT role, hasVoted FROM users WHERE id = ?",
      {
        replacements: [userId],
        transaction,
      }
    );

    if (!userRows.length) {
      await transaction.rollback();
      return res.status(404).json({
        message: "User tidak ditemukan",
      });
    }

    const user = userRows[0];

    // hanya user boleh voting
    if (user.role !== "user") {
      await transaction.rollback();
      return res.status(403).json({
        message: "Admin tidak boleh melakukan voting",
      });
    }

    // data tidak lengkap
    if (!candidateId) {
      await transaction.rollback();
      return res.status(400).json({
        message: "Data voting tidak lengkap",
      });
    }

    // user sudah voting
    if (user.hasVoted === 1) {
      await transaction.rollback();
      return res.status(400).json({
        message: "User sudah melakukan voting",
      });
    }

    // SIMPAN VOTE
    await sequelize.query(
      "INSERT INTO votes (user_id, candidate_id, created_at) VALUES (?, ?, NOW())",
      {
        replacements: [userId, candidateId],
        transaction,
      }
    );

    // UPDATE STATUS USER
    await sequelize.query(
      "UPDATE users SET hasVoted = 1 WHERE id = ?",
      {
        replacements: [userId],
        transaction,
      }
    );

    await transaction.commit();

    res.json({
      message: "✅ Voting berhasil",
    });
  } catch (err) {
    await transaction.rollback();
    console.error("ERROR VOTING:", err);
    res.status(500).json({
      message: "Gagal melakukan voting",
    });
  }
});

// ======================
// GET /api/votes/me
// Cek status voting user + kandidat yang dipilih
// ======================
router.get("/me", verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;

    const [rows] = await sequelize.query(
      `
      SELECT 
        u.hasVoted,
        v.candidate_id
      FROM users u
      LEFT JOIN votes v ON v.user_id = u.id
      WHERE u.id = ?
      `,
      { replacements: [userId] }
    );

    if (!rows.length) {
      return res.json({
        hasVoted: false,
        candidateId: null,
      });
    }

    res.json({
      hasVoted: rows[0].hasVoted === 1,
      candidateId: rows[0].candidate_id || null,
    });
  } catch (err) {
    console.error("ERROR CHECK VOTE:", err);
    res.status(500).json({
      hasVoted: false,
      candidateId: null,
    });
  }
});

// ======================
// GET /api/votes/results
// HASIL VOTING + FOTO
// ======================
router.get("/results", async (req, res) => {
  try {
    const results = await Vote.getResult();
    res.json(results);
  } catch (err) {
    console.error("ERROR RESULTS:", err);
    res.status(500).json({
      message: "Gagal mengambil hasil voting",
    });
  }
});

module.exports = router;
