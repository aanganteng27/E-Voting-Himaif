const express = require("express");
const router = express.Router();
const sequelize = require("../db");
const Voter = require("../models/Voter");
const Vote = require("../models/Vote");
const { verifyToken, isAdmin } = require("../middleware/authMiddleware");

// ============================
// GET /api/voting/status
// ============================
router.get("/status", async (req, res) => {
  try {
    const [rows] = await sequelize.query(
      "SELECT is_open, voting_start, voting_end FROM voting_status WHERE id = 1"
    );

    if (!rows || rows.length === 0) {
      return res.status(404).json({ message: "Status voting tidak ditemukan" });
    }

    const status = rows[0];
    const now = new Date();

    // Hitung countdown
    let countdown = null;
    if (status.voting_start && new Date(status.voting_start) > now) {
      countdown = { type: "will_start", until: new Date(status.voting_start) - now };
    } else if (status.voting_end && new Date(status.voting_end) > now) {
      countdown = { type: "will_end", until: new Date(status.voting_end) - now };
    }

    res.json({
      isOpen: status.is_open === 1,
      votingStart: status.voting_start,
      votingEnd: status.voting_end,
      countdown,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Gagal fetch status voting" });
  }
});

// ============================
// POST /api/voting/toggle (ADMIN)
// ============================
router.post("/toggle", verifyToken, isAdmin, async (req, res) => {
  try {
    const { isOpen, votingStart, votingEnd } = req.body;

    await sequelize.query(
      "UPDATE voting_status SET is_open = ?, voting_start = ?, voting_end = ?, updated_at = NOW() WHERE id = 1",
      { replacements: [isOpen ? 1 : 0, votingStart || null, votingEnd || null] }
    );

    res.json({ isOpen, votingStart, votingEnd });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Gagal toggle voting" });
  }
});

// ============================
// POST /api/voting (USER)
// ============================
router.post("/", verifyToken, async (req, res) => {
  try {
    const [statusRows] = await sequelize.query(
      "SELECT is_open, voting_start, voting_end FROM voting_status WHERE id = 1"
    );

    if (!statusRows || statusRows.length === 0) {
      return res.status(404).json({ message: "Status voting tidak ditemukan" });
    }

    const status = statusRows[0];
    const now = new Date();

    // 🔒 Cek status voting dan waktu
    if (
      status.is_open !== 1 ||
      (status.voting_start && new Date(status.voting_start) > now) ||
      (status.voting_end && new Date(status.voting_end) < now)
    ) {
      return res.status(403).json({
        message: "Voting belum dimulai atau sudah selesai",
      });
    }

    const { voterId, candidateId, nim, name } = req.body;
    if (!voterId || !candidateId || !nim || !name) {
      return res.status(400).json({ message: "Data voting tidak lengkap" });
    }

    // 🔒 Cegah double vote
    const [alreadyVote] = await sequelize.query(
      "SELECT id FROM votes WHERE user_id = ? LIMIT 1",
      { replacements: [voterId] }
    );

    if (alreadyVote.length > 0) {
      return res.status(400).json({ message: "Kamu sudah melakukan voting" });
    }

    await Vote.create(voterId, candidateId);

    // Jika voter belum ada di database, buat
    const [exists] = await Voter.findById(voterId);
    if (exists.length === 0) {
      const defaultPassword = "$2a$10$defaultpasswordhash1234567890";
      await Voter.create(nim, name, defaultPassword);
    }

    res.json({ message: "Voting berhasil" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Voting gagal" });
  }
});

module.exports = router;
