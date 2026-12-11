import { zValidator } from "@hono/zod-validator";
import { and, asc, count, eq, or, sql } from "drizzle-orm";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { db } from "../db/index.js";
import { cards, decks } from "../db/schema.js";
import {
    createCardSchema,
    getCardSchema,
    getCardsSchema,
    queryParamsSchema,
    updateCardSchema,
} from "../validators/schemas.js";
import { validationHook } from "../validators/validation-hook.js";

// Routes for managing cards within a deck.
const cardRoutes = new Hono();

// A missing parent returns 404, while an existing deck can legitimately have no cards.
function requireDeck(deckId: number) {
    const deck = db
        .select({ id: decks.id })
        .from(decks)
        .where(eq(decks.id, deckId))
        .get();
    if (!deck) throw new HTTPException(404, { message: "Deck not found" });
}

cardRoutes.get(
    "/decks/:deckId/cards",
    zValidator("param", getCardsSchema, validationHook),
    zValidator("query", queryParamsSchema, validationHook),
    (c) => {
        const { deckId } = c.req.valid("param");
        requireDeck(deckId);
        const { page, limit, search } = c.req.valid("query");
        // Scope to this deck first, then match either side of the card when searching.
        const filter = and(
            eq(cards.deckId, deckId),
            search
                ? or(
                      sql`contains_ci(${cards.front}, ${search}) = 1`,
                      sql`contains_ci(${cards.back}, ${search}) = 1`,
                  )
                : undefined,
        );
        // ID ordering provides a stable page order; limit and offset select one page.
        const data = db
            .select()
            .from(cards)
            .where(filter)
            .orderBy(asc(cards.id))
            .limit(limit)
            .offset((page - 1) * limit)
            .all();
        // Metadata counts every matching card, including matches on later pages.
        const total = db
            .select({ total: count() })
            .from(cards)
            .where(filter)
            .get()!.total;

        return c.json({
            data,
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        });
    },
);

cardRoutes.get(
    "/decks/:deckId/cards/:cardId",
    zValidator("param", getCardSchema, validationHook),
    (c) => {
        const { deckId, cardId } = c.req.valid("param");
        requireDeck(deckId);
        // Match both IDs so a card cannot be accessed through another deck.
        const card = db
            .select()
            .from(cards)
            .where(and(eq(cards.id, cardId), eq(cards.deckId, deckId)))
            .get();
        if (!card) throw new HTTPException(404, { message: "Card not found" });
        return c.json(card);
    },
);

cardRoutes.post(
    "/decks/:deckId/cards",
    zValidator("param", getCardsSchema, validationHook),
    zValidator("json", createCardSchema, validationHook),
    (c) => {
        const { deckId } = c.req.valid("param");
        requireDeck(deckId);
        const { front, back } = c.req.valid("json");
        // The URL controls ownership; an extra deckId field in the body is ignored.
        const card = db
            .insert(cards)
            .values({ deckId, front, back })
            .returning()
            .get();
        return c.json(card, 201);
    },
);

cardRoutes.patch(
    "/decks/:deckId/cards/:cardId",
    zValidator("param", getCardSchema, validationHook),
    zValidator("json", updateCardSchema, validationHook),
    (c) => {
        const { deckId, cardId } = c.req.valid("param");
        requireDeck(deckId);
        // The partial schema keeps only supplied fields, preserving the other side.
        const card = db
            .update(cards)
            .set(c.req.valid("json"))
            .where(and(eq(cards.id, cardId), eq(cards.deckId, deckId)))
            .returning()
            .get();
        if (!card) throw new HTTPException(404, { message: "Card not found" });
        return c.json(card);
    },
);

cardRoutes.delete(
    "/decks/:deckId/cards/:cardId",
    zValidator("param", getCardSchema, validationHook),
    (c) => {
        const { deckId, cardId } = c.req.valid("param");
        requireDeck(deckId);
        // Both IDs must match so this endpoint cannot delete another deck's card.
        const card = db
            .delete(cards)
            .where(and(eq(cards.id, cardId), eq(cards.deckId, deckId)))
            .returning()
            .get();
        if (!card) throw new HTTPException(404, { message: "Card not found" });
        return c.json({ message: "Card deleted successfully" });
    },
);

export default cardRoutes;
