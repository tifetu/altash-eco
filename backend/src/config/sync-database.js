import { sequelize } from "./database.js";

try {
  await sequelize.authenticate();
  await sequelize.sync();
  console.log("Database schema synchronized with Sequelize.");
} finally {
  await sequelize.close();
}
