import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";

const apiDirectory = fileURLToPath(new URL("../", import.meta.url));

// A separate process exercises each command's connection cleanup and exit status.
function runDatabaseScript(script: "migrate" | "seed", filename: string) {
    return spawnSync(
        process.execPath,
        ["--import", "tsx", `src/db/${script}.ts`],
        {
            cwd: apiDirectory,
            env: { ...process.env, DATABASE_URL: filename },
            encoding: "utf8",
            timeout: 30000,
        },
    );
}

test("migrations and seed persist data and can run repeatedly without erasing other decks", () => {
    // A file-backed temporary database verifies persistence across process boundaries.
    const directory = mkdtempSync(join(tmpdir(), "flashcards-test-"));
    const filename = join(directory, "sqlite.db");
    try {
        for (const script of ["migrate", "migrate", "seed"] as const) {
            const result = runDatabaseScript(script, filename);
            assert.equal(
                result.status,
                0,
                result.stderr || String(result.error),
            );
        }

        const first = new Database(filename);
        try {
            assert.equal(
                (
                    first
                        .prepare("SELECT count(*) AS total FROM decks")
                        .get() as { total: number }
                ).total,
                15,
            );
            assert.equal(
                (
                    first
                        .prepare("SELECT count(*) AS total FROM cards")
                        .get() as { total: number }
                ).total,
                168,
            );
            assert.equal(
                (
                    first
                        .prepare(
                            "SELECT count(*) AS total FROM __drizzle_migrations",
                        )
                        .get() as { total: number }
                ).total,
                2,
            );
            first.pragma("foreign_keys = ON");
            assert.throws(
                () =>
                    first
                        .prepare(
                            "INSERT INTO cards (deck_id, front, back) VALUES (999999, 'Q', 'A')",
                        )
                        .run(),
                /FOREIGN KEY/,
            );
            assert.throws(
                () => first.prepare("INSERT INTO decks DEFAULT VALUES").run(),
                /NOT NULL/,
            );
            first
                .prepare("INSERT INTO decks (title) VALUES (?)")
                .run("Personal deck");
        } finally {
            first.close();
        }

        // Re-seeding must preserve the personal deck and avoid duplicating sample cards.
        const seeded = runDatabaseScript("seed", filename);
        assert.equal(seeded.status, 0, seeded.stderr);
        const reopened = new Database(filename);
        try {
            assert.equal(
                (
                    reopened
                        .prepare("SELECT count(*) AS total FROM decks")
                        .get() as { total: number }
                ).total,
                16,
            );
            assert.equal(
                (
                    reopened
                        .prepare("SELECT count(*) AS total FROM cards")
                        .get() as { total: number }
                ).total,
                168,
            );
            assert.ok(
                reopened
                    .prepare("SELECT id FROM decks WHERE title = ?")
                    .get("Personal deck"),
            );
            assert.deepEqual(reopened.pragma("foreign_key_check"), []);
        } finally {
            reopened.close();
        }
    } finally {
        // This directory was created for this test; no project database is removed.
        rmSync(directory, { recursive: true, force: true });
    }
});

test("seed failure returns a nonzero exit code before migrations are applied", () => {
    const directory = mkdtempSync(join(tmpdir(), "flashcards-test-"));
    try {
        const result = runDatabaseScript("seed", join(directory, "sqlite.db"));
        assert.equal(result.status, 1);
        assert.match(result.stderr, /Seeding failed/);
    } finally {
        rmSync(directory, { recursive: true, force: true });
    }
});