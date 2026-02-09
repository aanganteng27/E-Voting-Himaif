const { DataTypes } = require("sequelize");
const sequelize = require("../db");

const Candidate = sequelize.define(
  "candidate", // 🔥 HARUS lowercase (sesuai tabel)
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
    },

    // ✅ PASLON
    paslon: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },

    name: {
      type: DataTypes.STRING,
      allowNull: false,
    },

    vice: {
      type: DataTypes.STRING,
      allowNull: false,
    },

    description: {
      type: DataTypes.TEXT,
      allowNull: false,
    },

    // ✅ PERJALANAN KARIR
    career: {
      type: DataTypes.TEXT,
      allowNull: true,
    },

    votes: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },

    photo: {
      type: DataTypes.STRING,
      allowNull: true,
    },
  },
  {
    tableName: "candidate", // 🔥 paksa ke tabel yang benar
    timestamps: false,
  }
);

module.exports = Candidate;
