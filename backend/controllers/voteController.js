const { sequelize } = require("../models/db");

// ==========================================
// 1. AMBIL SEMUA PEMILIH (Untuk Tabel Admin)
// ==========================================
exports.getAllVoters = async (req, res) => {
  try {
    // Kita ambil data dari tabel 'users' karena 'voters' tidak ada
    // Kita JOIN dengan tabel 'votes' dan 'candidates' untuk tahu siapa yang dipilih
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
      LEFT JOIN votes v ON u.id = v.user_id
      LEFT JOIN candidates c ON v.candidate_id = c.id
      WHERE u.role = 'user'
    `);

    res.json(rows);
  } catch (error) {
    console.error("Error getAllVoters:", error);
    res.status(500).json({ message: "Gagal mengambil data pemilih" });
  }
};

// ==========================================
// 2. VERIFIKASI AKUN (Oleh Admin)
// ==========================================
exports.verifyVoter = async (req, res) => {
  const { id } = req.params;
  try {
    await sequelize.query(
      "UPDATE users SET isVerified = 1 WHERE id = ?",
      { replacements: [id] }
    );
    res.json({ message: "Akun berhasil diverifikasi" });
  } catch (error) {
    console.error("Error verifyVoter:", error);
    res.status(500).json({ message: "Gagal memverifikasi akun" });
  }
};

// ==========================================
// 3. SUBMIT VOTE (Oleh Mahasiswa/User)
// ==========================================
exports.submitVote = async (req, res) => {
  const { user_id, candidate_id, voter_name } = req.body;

  try {
    // 1. Cek apakah user sudah voting
    const [check] = await sequelize.query(
      "SELECT id FROM votes WHERE user_id = ?",
      { replacements: [user_id] }
    );

    if (check.length > 0) {
      return res.status(400).json({ message: "User sudah melakukan voting" });
    }

    // 2. Simpan suara ke tabel votes
    await sequelize.query(
      "INSERT INTO votes (user_id, candidate_id, voter_name, created_at) VALUES (?, ?, ?, NOW())",
      { replacements: [user_id, candidate_id, voter_name] }
    );

    // 3. Update tabel users (Ganti 'voters' jadi 'users' agar tidak error)
    await sequelize.query(
      "UPDATE users SET hasVoted = 1, name = ? WHERE id = ?",
      { replacements: [voter_name, user_id] }
    );

    res.json({ message: "Vote berhasil disimpan" });
  } catch (error) {
    console.error("Error submitVote:", error);
    res.status(500).json({ message: "Gagal menyimpan vote" });
  }
};

// ==========================================
// 4. HASIL VOTING (Real-time)
// ==========================================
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
    console.error("Error getVoteResult:", error);
    res.status(500).json({ message: "Gagal mengambil hasil voting" });
  }
};

// ==========================================
// 5. HAPUS PEMILIH (Oleh Admin)
// ==========================================
exports.deleteVoter = async (req, res) => {
    const { id } = req.params;
    try {
      await sequelize.query("DELETE FROM users WHERE id = ?", { replacements: [id] });
      res.json({ message: "Data pemilih berhasil dihapus" });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Gagal menghapus data" });
    }
};