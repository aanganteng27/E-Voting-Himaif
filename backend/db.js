const { Sequelize } = require("sequelize");
require("dotenv").config();

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    dialect: "mysql",
    logging: false,
    define: {
      freezeTableName: true,
      timestamps: false, // created_at sudah manual
    },
  }
);

// Test koneksi otomatis
(async () => {
  try {
    await sequelize.authenticate();
    console.log("✅ MySQL connected successfully (Sequelize)");
  } catch (error) {
    console.error("❌ Unable to connect to MySQL:", error.message);
    process.exit(1);
  }
})();

module.exports = sequelize;
