import "dotenv/config";
import { defineConfig } from "prisma/config";

const databaseUrl = process.env.DATABASE_URL || (() => {
    const host = process.env.DB_HOST || "localhost";
    const port = process.env.DB_PORT || "8889";
    const user = encodeURIComponent(process.env.DB_USER || "root");
    const password = encodeURIComponent(process.env.DB_PASSWORD || "");
    const database = encodeURIComponent(process.env.DB_NAME || "altash_db");
    return `mysql://${user}:${password}@${host}:${port}/${database}`;
})();

export default defineConfig({
    schema: "prisma/schema.prisma",
    migrations: {
        path: "prisma/migrations"
    },
    datasource: {
        url: databaseUrl
    }
});
