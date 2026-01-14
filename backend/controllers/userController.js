// controllers/userController.js
const db = require("../config/db"); // koneksi MySQL

// GET semua pemilih (users role='user')
exports.getAllVoters = async (req, res) => {
  try {
    const [rows] = await db.query(
      "SELECT id, nim, name, hasVoted, created_at FROM users WHERE role='user'"
    );
    res.json(rows);
  } catch (err) {
    console.error("Gagal fetch pemilih:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// DELETE pemilih
exports.deleteVoter = async (req, res) => {
  try {
    const { id } = req.params;
    await db.query("DELETE FROM users WHERE id = ?", [id]);
    res.json({ message: "Pemilih berhasil dihapus" });
  } catch (err) {
    console.error("Gagal hapus pemilih:", err);
    res.status(500).json({ message: "Server error" });
  }
};
