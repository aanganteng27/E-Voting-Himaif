const jwt = require("jsonwebtoken");

// =======================
// VERIFY TOKEN (USER & ADMIN)
// =======================
exports.verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;

  // Format harus: Bearer <token>
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Token tidak ada atau format salah",
    });
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Simpan payload token ke request
    req.user = {
      id: decoded.id,
      role: decoded.role || "user", // fallback aman
    };

    next();
  } catch (err) {
    console.error("JWT ERROR:", err.message);
    return res.status(401).json({
      message: "Token tidak valid atau sudah kadaluarsa",
    });
  }
};

// =======================
// ADMIN ONLY
// =======================
exports.isAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      message: "Unauthorized",
    });
  }

  if (req.user.role !== "admin") {
    return res.status(403).json({
      message: "Akses khusus admin",
    });
  }

  next();
};
