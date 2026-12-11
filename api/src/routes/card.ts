import { zValidator } from "@hono/zod-validator";
import { and, asc, count, desc, eq, or, sql } from "drizzle-orm";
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

const cardRoutes = new Hono();

// An empty deck is valid, but a missing deck should return 404.
function requireDeck(deckId: number) {
    const deck = db
        .select({ id: decks.id })
        .from(decks)
        .where(eq(decks.id, deckId))
        .get();

    if (!deck) {
        throw new HTTPException(404, {
            message: "Deck not found",
        });
    }
}

cardRoutes.get(
    "/decks/:deckId/cards",
    zValidator("param", getCardsSchema, validationHook),
    zValidator("query", queryParamsSchema, validationHook),
    (c) => {
        const { deckId } = c.req.valid("param");
        const { page, limit, search, sort } = c.req.valid("query");

        requireDeck(deckId);

        // Search both sides of cards, restricted to the selected deck.
        const filter = and(
            eq(cards.deckId, deckId),
            search
                ? or(
                      sql`contains_ci(${cards.front}, ${search}) = 1`,
                      sql`contains_ci(${cards.back}, ${search}) = 1`,
                  )
                : undefined,
        );

        const dateOrder =
            sort === "asc" ? asc(cards.date) : desc(cards.date);

        const data = db
            .select()
            .from(cards)
            .where(filter)
            // Stable ordering prevents equal dates from changing page order.
            .orderBy(dateOrder, asc(cards.id))
            .limit(limit)
            .offset((page - 1) * limit)
            .all();

        // Use the same filter for the results and the pagination count.
        const totalCount = db
            .select({ total: count() })
            .from(cards)
            .where(filter)
            .get()!.total;

        return c.json({
            success: true,
            message: "Cards retrieved successfully",
            data,
            meta: {
                page,
                limit,
                totalPages: Math.ceil(totalCount / limit),
                totalCount,
            },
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

        if (!card) {
            throw new HTTPException(404, {
                message: "Card not found",
            });
        }

        return c.json({
            success: true,
            message: "Card retrieved successfully",
            data: card,
        });
    },
);

cardRoutes.post(
    "/decks/:deckId/cards",
    zValidator("param", getCardsSchema, validationHook),
    zValidator("json", createCardSchema, validationHook),
    (c) => {
        const { deckId } = c.req.valid("param");
        const { front, back } = c.req.valid("json");

        requireDeck(deckId);

        // Ownership comes from the URL; creation time comes from the server.
        const card = db
            .insert(cards)
            .values({
                deckId,
                front,
                back,
                date: new Date(),
            })
            .returning()
            .get();

        return c.json(
            {
                success: true,
                message: "Card created successfully",
                data: card,
            },
            201,
        );
    },
);

cardRoutes.patch(
    "/decks/:deckId/cards/:cardId",
    zValidator("param", getCardSchema, validationHook),
    zValidator("json", updateCardSchema, validationHook),
    (c) => {
        const { deckId, cardId } = c.req.valid("param");

        requireDeck(deckId);

        // Update only validated fields, preserving the other side and date.
        const card = db
            .update(cards)
            .set(c.req.valid("json"))
            .where(and(eq(cards.id, cardId), eq(cards.deckId, deckId)))
            .returning()
            .get();

        if (!card) {
            throw new HTTPException(404, {
                message: "Card not found",
            });
        }

        return c.json({
            success: true,
            message: "Card updated successfully",
            data: card,
        });
    },
);

cardRoutes.delete(
    "/decks/:deckId/cards/:cardId",
    zValidator("param", getCardSchema, validationHook),
    (c) => {
        const { deckId, cardId } = c.req.valid("param");

        requireDeck(deckId);

        // Matching both IDs prevents deleting a card from a different deck.
        const card = db
            .delete(cards)
            .where(and(eq(cards.id, cardId), eq(cards.deckId, deckId)))
            .returning()
            .get();

        if (!card) {
            throw new HTTPException(404, {
                message: "Card not found",
            });
        }

        return c.json({
            success: true,
            message: "Card deleted successfully",
            data: {
                id: card.id,
            },
        });
    },
);

export default cardRoutes;