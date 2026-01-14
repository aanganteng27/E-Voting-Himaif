const { sequelize } = require("../models/db");

// =======================
// SUBMIT vote (user)
// =======================
exports.submitVote = async (req, res) => {
  const { user_id, candidate_id, voter_name } = req.body; // ambil voter_name dari input user

  try {
    // cek apakah user sudah voting
    const [check] = await sequelize.query(
      "SELECT id FROM votes WHERE user_id = ?",
      { replacements: [user_id] }
    );

    if (check.length > 0) {
      return res.status(400).json({ message: "User sudah melakukan voting" });
    }

    // simpan vote
    await sequelize.query(
      "INSERT INTO votes (user_id, candidate_id, voter_name, created_at) VALUES (?, ?, ?, NOW())",
      { replacements: [user_id, candidate_id, voter_name] }
    );

    // ===== update tabel voters agar hasVoted = TRUE & nama sesuai input =====
    await sequelize.query(
      "UPDATE voters SET hasVoted = TRUE, name = ? WHERE nim = ?",
      { replacements: [voter_name, user_id] }
    );

    res.json({ message: "Vote berhasil disimpan" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Gagal menyimpan vote" });
  }
};

// =======================
// HASIL voting
// =======================
exports.getVoteResult = async (req, res) => {
  try {
    const [rows] = await sequelize.query(`
      SELECT c.id, c.name, COUNT(v.id) AS total_votes
      FROM candidates c
      LEFT JOIN votes v ON c.id = v.candidate_id
      GROUP BY c.id
    `);

    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Gagal mengambil hasil voting" });
  }
};
