import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import { fileURLToPath } from "node:url";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";

// Set this before importing the app so tests never use the project database.
process.env.DATABASE_URL = ":memory:";
const { connection, db } = await import("../src/db/index.js");
migrate(db, {
    migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)),
});
const { default: app } = await import("../src/app.js");

beforeEach(() => {
    connection.exec("DELETE FROM cards; DELETE FROM decks;");
});
after(() => connection.close());

async function request(
    path: string,
    method = "GET",
    body?: unknown,
    expectedStatus = 200,
) {
    const response = await app.request(path, {
        method,
        headers: {
            Origin: "https://example.com",
            ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const result = await response.json();
    assert.equal(response.status, expectedStatus, `${method} ${path}`);
    assert.equal(response.headers.get("access-control-allow-origin"), "*");
    assert.equal(result.success, expectedStatus < 400);
    assert.equal(typeof result.message, "string");
    assert.ok(Object.hasOwn(result, "data"));
    return result;
}

async function makeDeck(title = "JavaScript") {
    return (await request("/decks", "POST", { title }, 201)).data;
}

async function makeCard(deckId: number, front = "Question", back = "Answer") {
    return (await request(`/decks/${deckId}/cards`, "POST", { front, back }, 201)).data;
}

test("deck CRUD returns dates, counts, and unified responses", async () => {
    const deck = await makeDeck();
    assert.equal(deck.numberCards, 0);
    assert.ok(Number.isFinite(Date.parse(deck.date)));
    await makeCard(deck.id);
    assert.equal((await request(`/decks/${deck.id}`)).data.numberCards, 1);
    const updated = (await request(`/decks/${deck.id}`, "PATCH", { title: "React" })).data;
    assert.equal(updated.title, "React");
    assert.equal(updated.date, deck.date);
    assert.equal(updated.numberCards, 1);
    await request(`/decks/${deck.id}`, "DELETE");
    await request(`/decks/${deck.id}`, "GET", undefined, 404);
    // The foreign key must remove the deleted deck's cards as well.
    assert.deepEqual(connection.prepare("SELECT id FROM cards").all(), []);
});

test("card CRUD supports partial updates and preserves creation dates", async () => {
    const deck = await makeDeck();
    const card = await makeCard(deck.id);
    const path = `/decks/${deck.id}/cards/${card.id}`;
    assert.deepEqual((await request(path)).data, card);
    const first = (await request(path, "PATCH", { front: "New question" })).data;
    assert.equal(first.back, card.back);
    assert.equal(first.date, card.date);
    const second = (await request(path, "PATCH", { back: "New answer" })).data;
    assert.equal(second.front, "New question");
    assert.equal(second.back, "New answer");
    await request(path, "DELETE");
    await request(path, "GET", undefined, 404);
});

test("titles reject missing, invalid, and overlong values", async () => {
    const deck = await makeDeck("A".repeat(100));
    for (const body of [{}, { title: "" }, { title: "   " }, { title: "React!" },
        { title: "Bad_Name" }, { title: "A".repeat(101) }, { title: null }, { title: 42 }]) {
        for (const [path, method] of [["/decks", "POST"], [`/decks/${deck.id}`, "PATCH"]]) {
            const result = await request(path, method, body, 400);
            assert.equal(result.meta.name, "ZodError");
            assert.ok(result.meta.issues.length > 0);
        }
    }
});

test("card content accepts 500/1000 characters and rejects invalid bodies", async () => {
    const deck = await makeDeck();
    const card = await makeCard(deck.id, "Q".repeat(500), "A".repeat(1000));
    for (const body of [{}, { front: "Q" }, { back: "A" }, { front: "", back: "A" },
        { front: "Q", back: "   " }, { front: null, back: "A" },
        { front: "Q".repeat(501), back: "A" }, { front: "Q", back: "A".repeat(1001) }]) {
        await request(`/decks/${deck.id}/cards`, "POST", body, 400);
    }
    await request(`/decks/${deck.id}/cards/${card.id}`, "PATCH", {}, 400);
    await request(`/decks/${deck.id}/cards/${card.id}`, "PATCH", { back: "A".repeat(1001) }, 400);
});

test("deck search, sorting, and pagination use matching metadata", async () => {
    for (let i = 0; i < 25; i++) {
        const deck = await makeDeck(i < 12 ? `React ${i}` : `SQL ${i}`);
        // Fixed dates make the ordering assertion independent of test speed.
        connection.prepare("UPDATE decks SET date = ? WHERE id = ?")
            .run(1700000000 + i * 60, deck.id);
    }
    const first = await request("/decks?sort=asc");
    assert.equal(first.data.length, 10);
    assert.equal(first.data[0].title, "React 0");
    assert.deepEqual(first.meta, { page: 1, limit: 10, totalPages: 3, totalCount: 25 });
    assert.equal((await request("/decks?sort=desc")).data[0].title, "SQL 24");
    assert.equal((await request("/decks?page=3")).data.length, 5);
    const filtered = await request("/decks?search=rEaCt&page=2");
    assert.equal(filtered.meta.totalCount, 12);
    assert.equal(filtered.data.length, 2);
    assert.equal((await request("/decks?search=missing")).meta.totalCount, 0);
});

test("card search matches either side and stays within the selected deck", async () => {
    const deck = await makeDeck();
    const other = await makeDeck("Other");
    for (let i = 0; i < 12; i++) {
        const card = await makeCard(deck.id, i % 2 ? "Question" : "React", i % 2 ? "React" : "Answer");
        connection.prepare("UPDATE cards SET date = ? WHERE id = ?")
            .run(1700000000 + i * 60, card.id);
    }
    await makeCard(other.id, "React", "React");
    const asc = await request(`/decks/${deck.id}/cards?sort=asc`);
    const desc = await request(`/decks/${deck.id}/cards?sort=desc`);
    assert.ok(Date.parse(asc.data[0].date) < Date.parse(asc.data[9].date));
    assert.ok(Date.parse(desc.data[0].date) > Date.parse(desc.data[9].date));
    const result = await request(`/decks/${deck.id}/cards?search=rEaCt&page=2`);
    assert.equal(result.meta.totalCount, 12);
    assert.equal(result.data.length, 2);
});

test("empty lists and missing resources return the expected responses", async () => {
    const empty = await request("/decks");
    assert.deepEqual(empty.data, []);
    assert.equal(empty.meta.totalPages, 0);
    const deck = await makeDeck();
    assert.equal((await request(`/decks/${deck.id}/cards`)).meta.totalCount, 0);
    await request("/decks/999999", "GET", undefined, 404);
    await request("/decks/999999/cards", "GET", undefined, 404);
    await request("/missing", "GET", undefined, 404);
});

test("cards cannot be accessed through a different deck", async () => {
    const deck = await makeDeck();
    const other = await makeDeck("Other");
    const card = await makeCard(deck.id);
    for (const method of ["GET", "PATCH", "DELETE"]) {
        await request(`/decks/${other.id}/cards/${card.id}`, method,
            method === "PATCH" ? { front: "Changed" } : undefined, 404);
    }
    assert.equal((await request(`/decks/${deck.id}/cards/${card.id}`)).data.front, "Question");
});

test("invalid IDs, sort values, and pagination are rejected", async () => {
    const deck = await makeDeck();
    for (const id of ["two", "0", "-1", "1.5"]) {
        await request(`/decks/${id}`, "GET", undefined, 400);
        await request(`/decks/${deck.id}/cards/${id}`, "GET", undefined, 400);
    }
    for (const query of ["sort=wrong", "page=0", "page=1.5", "limit=0", "limit=101",
        "page=no", "page=9007199254740991&limit=100", "page=1&page=2"]) {
        await request(`/decks?${query}`, "GET", undefined, 400);
        await request(`/decks/${deck.id}/cards?${query}`, "GET", undefined, 400);
    }
});

test("malformed JSON returns a structured error and the API remains usable", async () => {
    const response = await app.request("/decks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{broken",
    });
    assert.equal(response.status, 400);
    assert.equal((await response.json()).success, false);
    await request("/decks");
});

test("CORS preflight allows JSON writes", async () => {
    const response = await app.request("/decks/1/cards/1", {
        method: "OPTIONS",
        headers: {
            Origin: "https://example.com",
            "Access-Control-Request-Method": "PATCH",
            "Access-Control-Request-Headers": "content-type",
        },
    });
    assert.equal(response.status, 204);
    assert.equal(response.headers.get("access-control-allow-origin"), "*");
    assert.match(response.headers.get("access-control-allow-methods") ?? "", /PATCH/);
    assert.match(response.headers.get("access-control-allow-headers") ?? "", /content-type/i);
});

test("unexpected database errors return 500 and recover", async () => {
    const originalError = console.error;
    connection.exec("ALTER TABLE decks RENAME TO unavailable_decks");
    console.error = () => {};
    try {
        const result = await request("/decks", "GET", undefined, 500);
        assert.equal(result.message, "Internal server error");
    } finally {
        console.error = originalError;
        connection.exec("ALTER TABLE unavailable_decks RENAME TO decks");
    }
    await request("/decks");
});