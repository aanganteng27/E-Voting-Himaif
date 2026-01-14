// backend/routes/voterRoutes.js
const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const sequelize = require("../models/db");

// =======================
// GET semua pemilih (ADMIN)
// =======================
router.get("/", async (req, res) => {
  try {
    const [voters] = await sequelize.query(`
      SELECT 
        v.id,
        v.nim,
        v.name,
        v.created_at,
        CASE 
          WHEN vo.id IS NOT NULL THEN true 
          ELSE false 
        END AS hasVoted,
        c.name AS candidate_name
      FROM voters v
      LEFT JOIN votes vo ON v.id = vo.user_id
      LEFT JOIN candidate c ON vo.candidate_id = c.id
      ORDER BY v.id ASC
    `);

    res.json(voters);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Gagal mengambil pemilih" });
  }
});

// =======================
// ADMIN TAMBAH PEMILIH
// POST /api/admin/voters
// =======================
router.post("/", async (req, res) => {
  const { nim, name, password } = req.body;

  if (!nim || !name || !password)
    return res.status(400).json({ message: "Semua field wajib diisi" });

  try {
    const hashed = await bcrypt.hash(password, 10);

    await sequelize.query(
      `INSERT INTO voters (nim, name, password, created_at)
       VALUES (?, ?, ?, NOW())`,
      { replacements: [nim, name, hashed] }
    );

    res.json({ message: "Pemilih berhasil ditambahkan" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Gagal menambah pemilih" });
  }
});

// =======================
// USER REGISTER SENDIRI
// POST /api/voters/register
// =======================
router.post("/register", async (req, res) => {
  const { nim, name, password } = req.body;

  if (!nim || !name || !password)
    return res.status(400).json({ message: "Semua field wajib diisi" });

  try {
    const hashed = await bcrypt.hash(password, 10);

    await sequelize.query(
      `INSERT INTO voters (nim, name, password, created_at)
       VALUES (?, ?, ?, NOW())`,
      { replacements: [nim, name, hashed] }
    );

    res.json({ message: "Registrasi berhasil" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Registrasi gagal" });
  }
});

// =======================
// DELETE pemilih (ADMIN)
// =======================
router.delete("/:id", async (req, res) => {
  const { id } = req.params;

  await sequelize.query("DELETE FROM votes WHERE user_id = ?", {
    replacements: [id],
  });

  await sequelize.query("DELETE FROM voters WHERE id = ?", {
    replacements: [id],
  });

  res.json({ message: "Pemilih dihapus" });
});

module.exports = router;
