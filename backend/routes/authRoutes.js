const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");
const { verifyToken } = require("../middleware/authMiddleware");

// =======================
// REGISTER USER
// =======================
router.post("/register", authController.registerUser);

// =======================
// LOGIN USER & ADMIN
// =======================
router.post("/login", authController.loginUser);

// =======================
// GET CURRENT LOGIN USER (UNTUK NAVBAR / PROFILE)
// =======================
router.get("/me", verifyToken, authController.getMe);

module.exports = router;
