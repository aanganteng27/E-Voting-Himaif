const { sequelize } = require("../models/db");

// =======================
// GET semua kandidat
// =======================
exports.getCandidates = async (req, res) => {
  try {
    const [rows] = await sequelize.query(`
      SELECT 
        id,
        name,
        vice,
        description,
        career,
        photo,
        votes
      FROM candidate
      ORDER BY id ASC
    `);

    res.json(rows);
  } catch (error) {
    console.error("ERROR GET CANDIDATES:", error);
    res.status(500).json({ message: "Gagal mengambil data kandidat" });
  }
};

// =======================
// TAMBAH kandidat (admin)
// =======================
exports.createCandidate = async (req, res) => {
  const { name, vice, description, career, photo } = req.body;

  if (!name || !vice) {
    return res.status(400).json({ message: "Nama dan wakil wajib diisi" });
  }

  try {
    await sequelize.query(
      `
      INSERT INTO candidate (name, vice, description, career, photo)
      VALUES (?, ?, ?, ?, ?)
      `,
      {
        replacements: [
          name,
          vice,
          description || null,
          career || null,
          photo || null,
        ],
      }
    );

    res.status(201).json({ message: "Kandidat berhasil ditambahkan" });
  } catch (error) {
    console.error("ERROR CREATE CANDIDATE:", error);
    res.status(500).json({ message: "Gagal menambah kandidat" });
  }
};
