import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import { fileURLToPath } from "node:url";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";

// All requests in this suite use an isolated database, never the local seed data.
process.env.DATABASE_URL = ":memory:";
// Import after setting the environment so the shared connection opens in memory.
const { connection, db } = await import("../src/db/index.js");
const { cards, decks } = await import("../src/db/schema.js");
migrate(db, {
    migrationsFolder: fileURLToPath(new URL("../drizzle", import.meta.url)),
});
const { default: app } = await import("../src/app.js");

beforeEach(() => {
    // Delete children before parents and reset data between tests.
    db.delete(cards).run();
    db.delete(decks).run();
});
after(() => connection.close());

// app.request runs the real routing, validation, and database code without a TCP port.
async function request(path: string, method = "GET", body?: unknown) {
    const response = await app.request(path, {
        method,
        ...(body === undefined
            ? {}
            : {
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(body),
              }),
    });
    assert.match(
        response.headers.get("content-type") ?? "",
        /application\/json/,
    );
    return { status: response.status, body: await response.json() };
}

async function makeDeck(title = "JavaScript") {
    const result = await request("/decks", "POST", { title });
    assert.equal(result.status, 201);
    return result.body as { id: number; title: string };
}

async function makeCard(deckId: number, front = "Question", back = "Answer") {
    const result = await request(`/decks/${deckId}/cards`, "POST", {
        front,
        back,
    });
    assert.equal(result.status, 201);
    return result.body as {
        id: number;
        deckId: number;
        front: string;
        back: string;
    };
}

test("deck CRUD returns the required objects and status codes", async () => {
    const deck = await makeDeck();
    assert.deepEqual(await request(`/decks/${deck.id}`), {
        status: 200,
        body: deck,
    });
    const updated = await request(`/decks/${deck.id}`, "PATCH", {
        title: "TypeScript",
    });
    assert.deepEqual(updated, {
        status: 200,
        body: { id: deck.id, title: "TypeScript" },
    });
    assert.deepEqual((await request("/decks")).body.data, [updated.body]);
    const removed = await request(`/decks/${deck.id}`, "DELETE");
    assert.equal(removed.status, 200);
    assert.equal(typeof removed.body.message, "string");
    assert.equal((await request(`/decks/${deck.id}`)).status, 404);
    assert.equal((await request(`/decks/${deck.id}`, "DELETE")).status, 404);
});

test("card CRUD supports front-only, back-only, and combined updates", async () => {
    const deck = await makeDeck();
    const card = await makeCard(deck.id);
    const path = `/decks/${deck.id}/cards/${card.id}`;
    assert.deepEqual(await request(path), { status: 200, body: card });
    assert.deepEqual(await request(path, "PATCH", { front: "New question" }), {
        status: 200,
        body: { ...card, front: "New question" },
    });
    assert.deepEqual(await request(path, "PATCH", { back: "New answer" }), {
        status: 200,
        body: { ...card, front: "New question", back: "New answer" },
    });
    assert.deepEqual(await request(path, "PATCH", { front: "Q", back: "A" }), {
        status: 200,
        body: { ...card, front: "Q", back: "A" },
    });
    const removed = await request(path, "DELETE");
    assert.equal(removed.status, 200);
    assert.equal(typeof removed.body.message, "string");
    assert.equal((await request(path)).status, 404);
});

test("deck pagination uses defaults and deterministic pages", async () => {
    for (let i = 1; i <= 25; i++) await makeDeck(`Deck ${i}`);
    const first = await request("/decks");
    assert.equal(first.status, 200);
    assert.equal(first.body.data.length, 20);
    assert.equal(first.body.page, 1);
    assert.equal(first.body.limit, 20);
    assert.equal(first.body.total, 25);
    assert.equal(first.body.totalPages, 2);
    const second = await request("/decks?page=2");
    assert.equal(second.body.data.length, 5);
    assert.equal(second.body.data[0].title, "Deck 21");
    const beyond = await request("/decks?page=99&limit=100");
    assert.deepEqual(beyond.body.data, []);
    assert.equal(beyond.body.total, 25);
    assert.equal(beyond.body.totalPages, 1);
});

test("card pagination stays within the requested deck", async () => {
    const deck = await makeDeck();
    const other = await makeDeck("Other");
    for (let i = 1; i <= 23; i++) await makeCard(deck.id, `Question ${i}`);
    await makeCard(other.id);
    const first = await request(`/decks/${deck.id}/cards`);
    assert.equal(first.status, 200);
    assert.equal(first.body.data.length, 20);
    assert.equal(first.body.page, 1);
    assert.equal(first.body.limit, 20);
    assert.equal(first.body.total, 23);
    assert.equal(first.body.totalPages, 2);
    const second = await request(`/decks/${deck.id}/cards?page=2`);
    assert.equal(second.body.data.length, 3);
    assert.equal(second.body.data[0].front, "Question 21");
    const beyond = await request(`/decks/${deck.id}/cards?page=10&limit=100`);
    assert.deepEqual(beyond.body.data, []);
    assert.equal(beyond.body.total, 23);
});

test("empty lists return zero counts and zero total pages", async () => {
    const empty = { data: [], page: 1, limit: 20, total: 0, totalPages: 0 };
    assert.deepEqual((await request("/decks")).body, empty);
    const deck = await makeDeck();
    assert.deepEqual((await request(`/decks/${deck.id}/cards`)).body, empty);
});

test("deck search is case insensitive and metadata counts only matches", async () => {
    await makeDeck("JavaScript");
    await makeDeck("Advanced JAVASCRIPT");
    await makeDeck("SQL");
    const result = await request("/decks?search=jAvAsCrIpT&limit=1&page=2");
    assert.equal(result.body.data[0].title, "Advanced JAVASCRIPT");
    assert.equal(result.body.total, 2);
    assert.equal(result.body.totalPages, 2);
    const none = await request("/decks?search=missing");
    assert.deepEqual(none.body.data, []);
    assert.equal(none.body.total, 0);
    assert.equal(none.body.totalPages, 0);
});

test("card search matches front or back without leaking other decks", async () => {
    const deck = await makeDeck();
    const other = await makeDeck("Other");
    await makeCard(deck.id, "JAVASCRIPT", "Language");
    await makeCard(deck.id, "Language", "JavaScript");
    await makeCard(deck.id, "Unrelated", "Unrelated");
    await makeCard(other.id, "JavaScript", "Elsewhere");
    const result = await request(
        `/decks/${deck.id}/cards?search=jAvAsCrIpT&page=2&limit=1`,
    );
    assert.equal(result.body.data.length, 1);
    assert.equal(result.body.data[0].back, "JavaScript");
    assert.equal(result.body.total, 2);
    assert.equal(result.body.totalPages, 2);
    const none = await request(`/decks/${deck.id}/cards?search=missing`);
    assert.deepEqual(none.body.data, []);
    assert.equal(none.body.total, 0);
    assert.equal(none.body.totalPages, 0);
});

test("search supports Unicode and treats SQL and wildcard text literally", async () => {
    const deck = await makeDeck("ÉCOLE 100%_complete");
    await makeDeck("Something else");
    await makeCard(deck.id, "ÉCOLE", "100%_complete");
    for (const search of ["école", "%_"]) {
        const query = encodeURIComponent(search);
        assert.equal((await request(`/decks?search=${query}`)).body.total, 1);
        assert.equal(
            (await request(`/decks/${deck.id}/cards?search=${query}`)).body
                .total,
            1,
        );
    }
    const query = encodeURIComponent("' OR 1=1 --");
    assert.equal((await request(`/decks?search=${query}`)).body.total, 0);
    assert.equal(
        (await request(`/decks/${deck.id}/cards?search=${query}`)).body.total,
        0,
    );
    assert.equal((await request("/decks?search=")).body.total, 2);
});

test("missing decks return 404 across deck and nested card operations", async () => {
    for (const [path, method, body] of [
        ["/decks/999999", "GET", undefined],
        ["/decks/999999", "PATCH", { title: "Missing" }],
        ["/decks/999999", "DELETE", undefined],
        ["/decks/999999/cards", "GET", undefined],
        ["/decks/999999/cards", "POST", { front: "Q", back: "A" }],
        ["/decks/999999/cards/1", "GET", undefined],
        ["/decks/999999/cards/1", "PATCH", { front: "Q" }],
        ["/decks/999999/cards/1", "DELETE", undefined],
    ] as const) {
        assert.deepEqual(await request(path, method, body), {
            status: 404,
            body: { error: "Deck not found" },
        });
    }
});

test("cards cannot be read, updated, or deleted through another deck", async () => {
    const deck = await makeDeck();
    const other = await makeDeck("Other");
    const card = await makeCard(deck.id);
    for (const cardId of [card.id, 999999]) {
        for (const method of ["GET", "PATCH", "DELETE"]) {
            assert.deepEqual(
                await request(
                    `/decks/${other.id}/cards/${cardId}`,
                    method,
                    method === "PATCH" ? { front: "Changed" } : undefined,
                ),
                {
                    status: 404,
                    body: { error: "Card not found" },
                },
            );
        }
    }
    assert.deepEqual(
        (await request(`/decks/${deck.id}/cards/${card.id}`)).body,
        card,
    );
});

test("deleting a deck cascades to its cards and preserves unrelated cards", async () => {
    const deck = await makeDeck();
    const other = await makeDeck("Other");
    await makeCard(deck.id);
    const survivor = await makeCard(other.id);
    await request(`/decks/${deck.id}`, "DELETE");
    assert.deepEqual(db.select().from(cards).all(), [survivor]);
    assert.equal((await request(`/decks/${other.id}/cards`)).body.total, 1);
});

test("deck bodies enforce types and 1–100 characters with detailed errors", async () => {
    const deck = await makeDeck();
    for (const body of [
        {},
        { title: "" },
        { title: 42 },
        { title: null },
        { title: "a".repeat(101) },
        null,
        [],
    ]) {
        for (const [path, method] of [
            ["/decks", "POST"],
            [`/decks/${deck.id}`, "PATCH"],
        ]) {
            const result = await request(path, method, body);
            assert.equal(result.status, 400);
            assert.equal(result.body.error, "Validation failed");
            assert.ok(result.body.details.length > 0);
            assert.equal(typeof result.body.details[0].message, "string");
        }
    }
    assert.equal(
        (await request("/decks", "POST", { title: "a".repeat(100) })).status,
        201,
    );
    assert.equal(
        (await request(`/decks/${deck.id}`, "PATCH", { title: "x" })).status,
        200,
    );
});

test("card bodies enforce required fields, types, and 1–500 characters", async () => {
    const deck = await makeDeck();
    const path = `/decks/${deck.id}/cards`;
    const card = await makeCard(deck.id);
    for (const body of [
        {},
        { front: "Q" },
        { back: "A" },
        { front: "", back: "A" },
        { front: "Q", back: "" },
        { front: "Q", back: 1 },
        { front: null, back: "A" },
        { front: "a".repeat(501), back: "A" },
        { front: "Q", back: "a".repeat(501) },
        null,
        [],
    ]) {
        const result = await request(path, "POST", body);
        assert.equal(result.status, 400);
        assert.ok(result.body.details.length > 0);
    }
    for (const body of [
        {},
        { unrelated: "ignored" },
        { front: "" },
        { back: null },
        { front: 1 },
        { front: "a".repeat(501) },
        { back: "a".repeat(501) },
    ]) {
        const result = await request(`${path}/${card.id}`, "PATCH", body);
        assert.equal(result.status, 400);
        assert.ok(result.body.details.length > 0);
    }
    assert.equal(
        (
            await request(path, "POST", {
                front: "a".repeat(500),
                back: "b".repeat(500),
            })
        ).status,
        201,
    );
    assert.equal(
        (
            await request(`${path}/${card.id}`, "PATCH", {
                front: "a".repeat(500),
                back: "b".repeat(500),
            })
        ).status,
        200,
    );
});

test("path validation runs on every deck and card operation", async () => {
    for (const id of [
        "0",
        "-1",
        "1.5",
        "abc",
        "9007199254740992",
        "Infinity",
    ]) {
        for (const [path, method, body] of [
            [`/decks/${id}`, "GET", undefined],
            [`/decks/${id}`, "PATCH", { title: "Valid" }],
            [`/decks/${id}`, "DELETE", undefined],
            [`/decks/${id}/cards`, "GET", undefined],
            [`/decks/${id}/cards`, "POST", { front: "Q", back: "A" }],
            [`/decks/1/cards/${id}`, "GET", undefined],
            [`/decks/1/cards/${id}`, "PATCH", { front: "Q" }],
            [`/decks/1/cards/${id}`, "DELETE", undefined],
            [`/decks/${id}/cards/1`, "GET", undefined],
        ] as const) {
            const result = await request(path, method, body);
            assert.equal(result.status, 400, `${method} ${path}`);
            assert.ok(result.body.details.length > 0);
        }
    }
});

test("pagination rejects invalid numbers, excess limits, duplicates, and unsafe offsets", async () => {
    const deck = await makeDeck();
    for (const query of [
        "page=0",
        "page=-1",
        "page=1.5",
        "page=no",
        "page=",
        "limit=0",
        "limit=101",
        "limit=1.5",
        "limit=abc",
        "page=9007199254740991&limit=100",
        "page=1&page=2",
        "search=a&search=b",
    ]) {
        for (const path of ["/decks", `/decks/${deck.id}/cards`]) {
            const result = await request(`${path}?${query}`);
            assert.equal(result.status, 400, `${path}?${query}`);
            assert.ok(result.body.details.length > 0);
        }
    }
});

test("malformed JSON and missing bodies do not crash any write endpoint", async () => {
    const deck = await makeDeck();
    const card = await makeCard(deck.id);
    for (const [path, method] of [
        ["/decks", "POST"],
        [`/decks/${deck.id}`, "PATCH"],
        [`/decks/${deck.id}/cards`, "POST"],
        [`/decks/${deck.id}/cards/${card.id}`, "PATCH"],
    ]) {
        for (const init of [
            {
                headers: { "Content-Type": "application/json" },
                body: "{broken",
            },
            { headers: { "Content-Type": "application/json" }, body: "" },
            {
                headers: { "Content-Type": "text/plain" },
                body: '{"title":"Test"}',
            },
        ]) {
            const result = await app.request(path, { method, ...init });
            assert.equal(result.status, 400);
            assert.equal(typeof (await result.json()).error, "string");
        }
        assert.equal((await request(path, method)).status, 400);
    }
    assert.equal((await request("/decks")).status, 200);
    assert.equal((await request(`/decks/${deck.id}/cards`)).status, 200);
});

test("extra body fields cannot overwrite IDs or move cards to another deck", async () => {
    const deck = await makeDeck();
    const other = await makeDeck("Other");
    const card = await request(`/decks/${deck.id}/cards`, "POST", {
        front: "Q",
        back: "A",
        id: 999999,
        deckId: other.id,
    });
    assert.equal(card.status, 201);
    assert.notEqual(card.body.id, 999999);
    assert.equal(card.body.deckId, deck.id);
    const updated = await request(
        `/decks/${deck.id}/cards/${card.body.id}`,
        "PATCH",
        { front: "Changed", id: 999999, deckId: other.id },
    );
    assert.equal(updated.body.id, card.body.id);
    assert.equal(updated.body.deckId, deck.id);
    const deckUpdated = await request(`/decks/${deck.id}`, "PATCH", {
        title: "Changed",
        id: other.id,
    });
    assert.equal(deckUpdated.body.id, deck.id);
});

test("unknown routes return JSON 404", async () => {
    assert.deepEqual(await request("/missing"), {
        status: 404,
        body: { error: "Route not found" },
    });
});

test("unexpected database errors return generic JSON 500 and the app recovers", async () => {
    // Temporarily remove the expected table name to trigger a real database failure.
    connection.exec("ALTER TABLE decks RENAME TO unavailable_decks");
    const original = console.error;
    const logs: unknown[][] = [];
    console.error = (...args) => {
        logs.push(args);
    };
    try {
        assert.deepEqual(await request("/decks"), {
            status: 500,
            body: { error: "Internal server error" },
        });
        assert.equal(logs.length, 1);
        assert.equal((await request("/")).status, 200);
    } finally {
        console.error = original;
        connection.exec("ALTER TABLE unavailable_decks RENAME TO decks");
    }
    assert.equal((await request("/decks")).status, 200);
});
