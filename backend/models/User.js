// models/User.js
const { DataTypes } = require("sequelize")
const sequelize = require("../db")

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
      allowNull: true, // admin tidak pakai nim
    },

    name: {
      type: DataTypes.STRING(100),
      allowNull: true, // user lama boleh null
    },

    email: {
      type: DataTypes.STRING(100),
      unique: true,
      allowNull: true, // hanya admin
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
  },
  {
    freezeTableName: true,
    timestamps: false,
  }
)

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
  })
}

// =======================
// FIND USER BY NIM
// =======================
const findUserByNim = async (nim) => {
  return await User.findOne({
    where: { nim, role: "user" },
  })
}

// =======================
// FIND ADMIN BY EMAIL
// =======================
const findAdminByEmail = async (email) => {
  return await User.findOne({
    where: { email, role: "admin" },
  })
}

// =======================
// FIND USER BY ID (TOKEN)
// =======================
const findById = async (id) => {
  return await User.findByPk(id, {
    attributes: ["id", "nim", "name", "email", "role", "hasVoted"],
  })
}

// =======================
// EXPORT
// =======================
module.exports = {
  User,
  registerUser,
  findUserByNim,
  findAdminByEmail,
  findById,
}
