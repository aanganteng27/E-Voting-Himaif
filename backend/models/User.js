// models/User.js
const { DataTypes } = require("sequelize");
const sequelize = require("../db");

// =======================
// MODEL USER (USER = PEMILIH)
// =======================
const User = sequelize.define(
  "users",
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    nim: {
      type: DataTypes.STRING(30),
      unique: true,
      allowNull: true,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    email: {
      type: DataTypes.STRING(100),
      unique: true,
      allowNull: true,
    },
    password: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    role: {
      type: DataTypes.ENUM("admin", "user"),
      allowNull: false,
      defaultValue: "user",
    },
    hasVoted: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    // 🔥 TAMBAHKAN INI AGAR SEQUELIZE BISA MEMBACA KOLOM DI DB
    isVerified: {
      type: DataTypes.INTEGER, // Pakai INTEGER karena di MySQL TINYINT/INT
      allowNull: false,
      defaultValue: 0,
    },
  },
  {
    freezeTableName: true,
    timestamps: false,
  }
);

// =======================
// REGISTER USER (MAHASISWA)
// =======================
const registerUser = async ({ nim, name, password }) => {
  return await User.create({
    nim,
    name,
    password,
    role: "user",
    hasVoted: false,
    isVerified: 0, // Default 0 untuk register mandiri
  });
};

// =======================
// FIND USER BY NIM
// =======================
const findUserByNim = async (nim) => {
  return await User.findOne({
    where: { nim, role: "user" },
  });
};

// =======================
// FIND ADMIN BY EMAIL
// =======================
const findAdminByEmail = async (email) => {
  return await User.findOne({
    where: { email, role: "admin" },
  });
};

// =======================
// FIND USER BY ID (TOKEN)
// =======================
const findById = async (id) => {
  return await User.findByPk(id, {
    // 🔥 TAMBAHKAN isVerified DI LIST ATRIBUT
    attributes: ["id", "nim", "name", "email", "role", "hasVoted", "isVerified"],
  });
};

module.exports = {
  User,
  registerUser,
  findUserByNim,
  findAdminByEmail,
  findById,
};