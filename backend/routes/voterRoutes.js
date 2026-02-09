const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const sequelize = require("../models/db");

// ============================================================
// GET semua pemilih (Tampil di KelolaPemilih.jsx)
// ============================================================
router.get("/", async (req, res) => {
  try {
    /**
     * Menggunakan alias 'AS isVerified' untuk memastikan 
     * key object yang dikirim ke Frontend tidak berubah menjadi lowercase oleh MySQL driver
     */
    const [voters] = await sequelize.query(`
      SELECT 
        u.id,
        u.nim,
        u.name,
        u.isVerified AS isVerified,
        u.created_at,
        u.hasVoted,
        MAX(c.name) AS candidate_name
      FROM users u
      LEFT JOIN votes vo ON u.id = vo.user_id
      LEFT JOIN candidate c ON vo.candidate_id = c.id
      WHERE u.role = 'user'
      GROUP BY u.id
      ORDER BY u.id ASC
    `);

    res.json(voters);
  } catch (err) {
    console.error("Error Fetch Voters:", err);
    res.status(500).json({ message: "Gagal mengambil pemilih" });
  }
});

// ============================================================
// ADMIN TAMBAH PEMILIH (Langsung Aktif)
// ============================================================
router.post("/", async (req, res) => {
  const { nim, name, password } = req.body;

  if (!nim || !name || !password)
    return res.status(400).json({ message: "Semua field wajib diisi" });

  try {
    const hashed = await bcrypt.hash(password, 10);

    /**
     * PENTING: Nilai isVerified diset hardcode 1 (Satu)
     * Karena ini diinput langsung oleh Admin di Dashboard Kelola Pemilih
     */
    await sequelize.query(
      `INSERT INTO users (nim, name, password, role, hasVoted, isVerified, created_at)
       VALUES (?, ?, ?, 'user', 0, 1, NOW())`,
      { replacements: [nim, name, hashed] }
    );

    res.json({ message: "Pemilih berhasil ditambahkan dan langsung aktif" });
  } catch (err) {
    console.error("Error Admin Add Voter:", err);
    res.status(500).json({ message: "Gagal menambah pemilih" });
  }
});

// ============================================================
// UPDATE DATA PEMILIH (Fungsi Edit untuk Admin)
// ============================================================
router.put("/:id", async (req, res) => {
  const { id } = req.params;
  const { nim, name, password } = req.body;

  if (!nim || !name) {
    return res.status(400).json({ message: "NIM dan Nama wajib diisi" });
  }

  try {
    // 1. Cek apakah NIM sudah digunakan oleh user lain
    const [existing] = await sequelize.query(
      "SELECT id FROM users WHERE nim = ? AND id != ?",
      { replacements: [nim, id] }
    );

    if (existing.length > 0) {
      return res.status(400).json({ message: "NIM sudah terdaftar pada pengguna lain" });
    }

    // 2. Jika password diisi, update dengan password baru. Jika kosong, biarkan password lama.
    if (password && password.trim() !== "") {
      const hashed = await bcrypt.hash(password, 10);
      await sequelize.query(
        "UPDATE users SET nim = ?, name = ?, password = ? WHERE id = ?",
        { replacements: [nim, name, hashed, id] }
      );
    } else {
      await sequelize.query(
        "UPDATE users SET nim = ?, name = ? WHERE id = ?",
        { replacements: [nim, name, id] }
      );
    }

    res.json({ message: "Data pemilih berhasil diperbarui" });
  } catch (err) {
    console.error("Error Update Voter:", err);
    res.status(500).json({ message: "Gagal memperbarui data pemilih" });
  }
});

// ============================================================
// USER REGISTER SENDIRI (Status Pending)
// ============================================================
router.post("/register", async (req, res) => {
  const { nim, name, password } = req.body;

  if (!nim || !name || !password)
    return res.status(400).json({ message: "Semua field wajib diisi" });

  try {
    const hashed = await bcrypt.hash(password, 10);

    /**
     * isVerified diset 0 agar muncul sebagai 'Pending'
     * Membutuhkan verifikasi (tombol Setujui) dari Admin
     */
    await sequelize.query(
      `INSERT INTO users (nim, name, password, role, hasVoted, isVerified, created_at)
       VALUES (?, ?, ?, 'user', 0, 0, NOW())`,
      { replacements: [nim, name, hashed] }
    );

    res.json({ message: "Registrasi berhasil, menunggu verifikasi admin" });
  } catch (err) {
    console.error("Error User Register:", err);
    res.status(500).json({ message: "Registrasi gagal" });
  }
});

// ============================================================
// VERIFIKASI PEMILIH (Tombol Setujui di KelolaPemilih.jsx)
// ============================================================
router.patch("/verify/:id", async (req, res) => {
  const { id } = req.params;
  try {
    // Mengubah status pending (0) menjadi aktif (1)
    await sequelize.query("UPDATE users SET isVerified = 1 WHERE id = ?", {
      replacements: [id],
    });
    res.json({ message: "Akun berhasil diaktifkan" });
  } catch (err) {
    console.error("Error Verify Account:", err);
    res.status(500).json({ message: "Gagal memverifikasi akun" });
  }
});

// ============================================================
// DELETE pemilih
// ============================================================
router.delete("/:id", async (req, res) => {
  const { id } = req.params;

  try {
    // Hapus data voting terlebih dahulu untuk menghindari Foreign Key Constraint error
    await sequelize.query("DELETE FROM votes WHERE user_id = ?", {
      replacements: [id],
    });

    // Menghapus data user utama
    await sequelize.query("DELETE FROM users WHERE id = ?", {
      replacements: [id],
    });

    res.json({ message: "Pemilih berhasil dihapus" });
  } catch (err) {
    console.error("Error Delete Voter:", err);
    res.status(500).json({ message: "Gagal menghapus pemilih" });
  }
});

module.exports = router;