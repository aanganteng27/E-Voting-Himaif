const { sequelize } = require("../models/db");
const fs = require("fs");
const path = require("path");

// =======================
// GET semua kandidat
// =======================
exports.getCandidates = async (req, res) => {
  try {
    const [rows] = await sequelize.query(`
      SELECT 
        id,
        paslon,
        name,
        vice,
        description,
        career,
        photo,
        votes
      FROM candidate
      ORDER BY paslon ASC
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
  const {
    paslon,
    name,
    vice,
    description,
    career,
    photo,
  } = req.body;

  if (!paslon || !name || !vice) {
    return res.status(400).json({
      message: "Paslon, nama, dan wakil wajib diisi",
    });
  }

  try {
    // 🔒 Validasi paslon hanya 1 - 3
    if (![1, 2, 3].includes(Number(paslon))) {
      return res.status(400).json({
        message: "Paslon hanya boleh 1, 2, atau 3",
      });
    }

    // 🔒 Cek apakah paslon sudah dipakai
    const [existing] = await sequelize.query(
      `SELECT id FROM candidate WHERE paslon = ?`,
      {
        replacements: [paslon],
      }
    );

    if (existing.length > 0) {
      return res.status(400).json({
        message: `Paslon ${paslon} sudah terdaftar`,
      });
    }

    await sequelize.query(
      `
      INSERT INTO candidate (
        paslon,
        name,
        vice,
        description,
        career,
        photo,
        votes
      )
      VALUES (?, ?, ?, ?, ?, ?, 0)
      `,
      {
        replacements: [
          paslon,
          name,
          vice,
          description || null,
          career || null,
          photo || null,
        ],
      }
    );

    res.status(201).json({
      message: "Kandidat berhasil ditambahkan",
    });
  } catch (error) {
    console.error("ERROR CREATE CANDIDATE:", error);
    res.status(500).json({
      message: "Gagal menambah kandidat",
    });
  }
};

// ============================================================
// HAPUS kandidat (admin) - DENGAN PENGHAPUSAN FILE FISIK
// ============================================================
exports.deleteCandidate = async (req, res) => {
  const { id } = req.params;

  try {
    // 1. Ambil info foto dari database sebelum datanya dihapus
    const [rows] = await sequelize.query(
      `SELECT photo FROM candidate WHERE id = ?`,
      { replacements: [id] }
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Kandidat tidak ditemukan" });
    }

    const photoName = rows[0].photo;

    // 2. Logic Penghapusan File Fisik di Folder Uploads
    if (photoName) {
      // Path disesuaikan: naik satu level dari folder controllers ke root backend, lalu masuk ke uploads
      const filePath = path.join(__dirname, "../uploads", photoName);

      // Cek apakah file ada sebelum mencoba menghapus
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        console.log(`Berhasil menghapus file fisik: ${photoName}`);
      } else {
        console.log(`File fisik tidak ditemukan, melewatkan proses unlink: ${photoName}`);
      }
    }

    // 3. Hapus data dari database setelah file fisik dipastikan tertangani
    await sequelize.query(`DELETE FROM candidate WHERE id = ?`, {
      replacements: [id],
    });

    res.json({
      message: "Kandidat dan file foto berhasil dihapus permanen",
    });
  } catch (error) {
    console.error("ERROR DELETE CANDIDATE:", error);
    res.status(500).json({
      message: "Gagal menghapus kandidat dari server",
    });
  }
};