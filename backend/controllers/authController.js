const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

// =======================
// REGISTER USER
// =======================
const registerUser = async (req, res) => {
  try {
    const { nim, name, password } = req.body;

    if (!nim || !name || !password) {
      return res.status(400).json({
        message: "NIM, nama, dan password wajib diisi",
      });
    }

    const existing = await User.findUserByNim(nim);
    if (existing) {
      return res.status(400).json({
        message: "NIM sudah terdaftar",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Saat register mandiri, pastikan di model/database default isVerified adalah 0 (Pending)
    const user = await User.registerUser({
      nim,
      name,
      password: hashedPassword,
    });

    res.status(201).json({
      message: "Registrasi berhasil, silakan tunggu verifikasi admin",
      user: {
        id: user.id,
        nim: user.nim,
        name: user.name,
        role: user.role,
        hasVoted: user.hasVoted,
      },
    });
  } catch (err) {
    console.error("REGISTER ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// =======================
// LOGIN USER & ADMIN
// =======================
const loginUser = async (req, res) => {
  try {
    const { identifier, password } = req.body;

    if (!identifier || !password) {
      return res.status(400).json({
        message: "Identifier dan password wajib diisi",
      });
    }

    let user = await User.findUserByNim(identifier);
    if (!user) {
      user = await User.findAdminByEmail(identifier);
    }

    if (!user) {
      return res.status(401).json({
        message: "User atau Admin tidak ditemukan",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Password salah" });
    }

    // ============================================================
    // PROTEKSI VERIFIKASI: Cek apakah user sudah disetujui admin
    // ============================================================
    if (user.role === 'user' && Number(user.isVerified) !== 1) {
      return res.status(403).json({ 
        message: "Akun Anda belum aktif. Silakan tunggu verifikasi dari Admin." 
      });
    }
    // ============================================================

    const token = jwt.sign(
      {
        id: user.id,      // 🔥 ini dipakai di /me
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      token,
      role: user.role,
      name: user.name || "Admin",
      hasVoted: user.hasVoted,
    });
  } catch (err) {
    console.error("LOGIN ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// =======================
// GET CURRENT LOGIN USER (NAVBAR)
// =======================
const getMe = async (req, res) => {
  try {
    // ⛔ JANGAN pakai .select()
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        message: "User tidak ditemukan",
      });
    }

    res.json({
      id: user.id,
      nim: user.nim,
      name: user.name,   // 🔥 NAMA DARI REGISTER
      role: user.role,
    });
  } catch (err) {
    console.error("GET ME ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

module.exports = {
  registerUser,
  loginUser,
  getMe,
};