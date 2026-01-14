const express = require("express")
const router = express.Router()
const sequelize = require("../models/db")
const { verifyToken } = require("../middleware/authMiddleware")

// ======================
// POST /api/votes
// User melakukan voting (JWT)
// ======================
router.post("/", verifyToken, async (req, res) => {
  const transaction = await sequelize.transaction()

  try {
    const { candidateId } = req.body
    const userId = req.user.id

    // ======================
    // VALIDASI ROLE DARI DATABASE (FIX UTAMA)
    // ======================
    const [userRows] = await sequelize.query(
      "SELECT role, hasVoted FROM users WHERE id = ?",
      {
        replacements: [userId],
        transaction
      }
    )

    if (!userRows.length) {
      await transaction.rollback()
      return res.status(404).json({
        message: "User tidak ditemukan"
      })
    }

    const user = userRows[0]

    // ❌ hanya user boleh voting
    if (user.role !== "user") {
      await transaction.rollback()
      return res.status(403).json({
        message: "Admin tidak boleh melakukan voting"
      })
    }

    // ❌ data tidak lengkap
    if (!candidateId) {
      await transaction.rollback()
      return res.status(400).json({
        message: "Data voting tidak lengkap"
      })
    }

    // ❌ user sudah voting
    if (user.hasVoted === 1) {
      await transaction.rollback()
      return res.status(400).json({
        message: "User sudah melakukan voting"
      })
    }

    // ======================
    // SIMPAN VOTE
    // ======================
    await sequelize.query(
      "INSERT INTO votes (user_id, candidate_id, created_at) VALUES (?, ?, NOW())",
      {
        replacements: [userId, candidateId],
        transaction
      }
    )

    // ======================
    // UPDATE STATUS USER
    // ======================
    await sequelize.query(
      "UPDATE users SET hasVoted = 1 WHERE id = ?",
      {
        replacements: [userId],
        transaction
      }
    )

    await transaction.commit()

    res.json({
      message: "✅ Voting berhasil"
    })
  } catch (err) {
    await transaction.rollback()
    console.error("ERROR VOTING:", err)
    res.status(500).json({
      message: "Gagal melakukan voting"
    })
  }
})

// ======================
// GET /api/votes/me
// Cek status voting user
// ======================
router.get("/me", verifyToken, async (req, res) => {
  try {
    const userId = req.user.id

    const [rows] = await sequelize.query(
      "SELECT hasVoted FROM users WHERE id = ?",
      { replacements: [userId] }
    )

    res.json({
      hasVoted: rows.length > 0 && rows[0].hasVoted === 1
    })
  } catch (err) {
    console.error("ERROR CHECK VOTE:", err)
    res.status(500).json({ hasVoted: false })
  }
})

// ======================
// GET /api/votes/results
// Ambil hasil voting
// ======================
router.get("/results", async (req, res) => {
  try {
    const [rows] = await sequelize.query(`
      SELECT 
        c.id,
        c.name,
        COUNT(v.id) AS votes
      FROM candidate c
      LEFT JOIN votes v ON v.candidate_id = c.id
      GROUP BY c.id
      ORDER BY votes DESC
    `)

    const totalVotes = rows.reduce(
      (sum, r) => sum + Number(r.votes),
      0
    )

    const results = rows.map(r => ({
      id: r.id,
      name: r.name,
      votes: Number(r.votes),
      percent: totalVotes
        ? Math.round((r.votes / totalVotes) * 100)
        : 0
    }))

    res.json(results)
  } catch (err) {
    console.error("ERROR RESULTS:", err)
    res.status(500).json({
      message: "Gagal mengambil hasil voting"
    })
  }
})

module.exports = router
