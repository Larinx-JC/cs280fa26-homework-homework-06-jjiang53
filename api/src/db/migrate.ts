import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { fileURLToPath } from "node:url";
import { connection, db } from "./index.js";

try {
    console.log("Running migrations...");
    // Drizzle records applied migrations and only executes pending SQL files.
    migrate(db, {
        migrationsFolder: fileURLToPath(
            new URL("../../drizzle", import.meta.url),
        ),
    });
    console.log("Migrations completed.");
} catch (error) {
    console.error("Migrations failed:", error);
    // Report failure to pnpm while still allowing finally to release the connection.
    process.exitCode = 1;
} finally {
    connection.close();
}
