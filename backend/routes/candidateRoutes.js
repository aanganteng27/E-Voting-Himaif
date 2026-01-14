const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const sequelize = require("../models/db");
const Candidate = require("../models/Candidate");

// ============================
// Multer config
// ============================
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, Date.now() + ext);
  },
});
const upload = multer({ storage });

// ============================
// GET /api/candidates
// ============================
router.get("/", async (req, res) => {
  try {
    const [rows] = await sequelize.query(`
      SELECT 
        c.id,
        c.name,
        c.vice,
        c.description,
        c.career,
        c.photo,
        COUNT(v.id) AS votes
      FROM candidate c
      LEFT JOIN votes v ON v.candidate_id = c.id
      GROUP BY c.id
      ORDER BY votes DESC
    `);

    res.json(rows);
  } catch (err) {
    console.error("Fetch candidates error:", err);
    res.status(500).json({ message: "Gagal mengambil kandidat" });
  }
});

// ============================
// POST /api/candidates
// ============================
router.post("/", upload.single("photo"), async (req, res) => {
  try {
    const { name, vice, description, career } = req.body;
    const photo = req.file ? `/uploads/${req.file.filename}` : null;

    const candidate = await Candidate.create({
      name,
      vice,
      description,
      career,
      photo,
    });

    res.json({
      ...candidate.toJSON(),
      votes: 0,
    });
  } catch (err) {
    console.error("Add candidate error:", err);
    res.status(500).json({ message: "Gagal menambahkan kandidat" });
  }
});

// ============================
// DELETE /api/candidates/:id
// ============================
router.delete("/:id", async (req, res) => {
  try {
    const id = req.params.id;
    await Candidate.destroy({ where: { id } });
    res.json({ message: "Berhasil dihapus" });
  } catch (err) {
    console.error("Delete candidate error:", err);
    res.status(500).json({ message: "Gagal menghapus kandidat" });
  }
});

module.exports = router;
