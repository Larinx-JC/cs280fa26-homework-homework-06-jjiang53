import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { fileURLToPath } from "node:url";
import * as schema from "./schema.js";

// Tests override DATABASE_URL; normal runs resolve sqlite.db from the project layout.
// This relative URL works from both src/db and the compiled dist/db directory.
const databasePath =
    process.env.DATABASE_URL ??
    fileURLToPath(new URL("../../sqlite.db", import.meta.url));

export const connection = new Database(databasePath);

// SQLite requires foreign keys to be enabled for each connection.
connection.pragma("foreign_keys = ON");

// SQLite's built-in case folding only covers ASCII; use Unicode-aware matching.
// Returning 1 or 0 lets SQL filters use this function for literal substring searches.
connection.function("contains_ci", { deterministic: true }, (value, search) => {
    return typeof value === "string" &&
        typeof search === "string" &&
        value.toLowerCase().includes(search.toLowerCase())
        ? 1
        : 0;
});

// All routes share this connection and use the table definitions for typed queries.
export const db = drizzle(connection, { schema });
