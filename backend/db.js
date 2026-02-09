const { Sequelize } = require("sequelize")
require("dotenv").config()

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    dialect: "mysql",
    logging: false,

    // 🔥 KUNCI TIMEZONE WIB (INI YANG HILANG SEBELUMNYA)
    timezone: "+07:00",
    dialectOptions: {
      timezone: "local",
    },

    define: {
      freezeTableName: true,
      timestamps: false, // created_at sudah manual
    },
  }
)

// ==========================
// TEST KONEKSI + TIMEZONE
// ==========================
;(async () => {
  try {
    await sequelize.authenticate()
    console.log("✅ MySQL connected successfully (Sequelize)")
    console.log(
      "🕒 Server Date Test:",
      new Date().toString() // HARUS GMT+0700 (WIB)
    )
  } catch (error) {
    console.error("❌ Unable to connect to MySQL:", error.message)
    process.exit(1)
  }
})()

module.exports = sequelize
