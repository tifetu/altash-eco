import { sequelize } from "./config/database.js";

async function testDatabase() {
  try {
    await sequelize.authenticate();
    await sequelize.query("SELECT 1");
    console.log("MySQL connected successfully!");
  } catch (error) {
    console.error("Database connection failed:", error);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

testDatabase();