import type { Config } from "drizzle-kit";
import { fileURLToPath } from "node:url";

// Drizzle Kit compares the schema with saved snapshots to generate SQL migrations.
export default {
    dialect: "sqlite",
    schema: "./src/db/schema.ts",
    out: "./drizzle",
    // Use the same database-path override as the runtime connection.
    dbCredentials: {
        url:
            process.env.DATABASE_URL ??
            fileURLToPath(new URL("./sqlite.db", import.meta.url)),
    },
} satisfies Config;
