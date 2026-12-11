import { zValidator } from "@hono/zod-validator";
import { asc, count, desc, eq, sql } from "drizzle-orm";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { db } from "../db/index.js";
import { cards, decks } from "../db/schema.js";
import {
    createDeckSchema,
    getDeckSchema,
    queryParamsSchema,
    updateDeckSchema,
} from "../validators/schemas.js";
import { validationHook } from "../validators/validation-hook.js";

const deckRoutes = new Hono();

// Count matching card IDs rather than joined rows, so empty decks return zero.
const deckFields = {
    id: decks.id,
    title: decks.title,
    date: decks.date,
    numberCards: count(cards.id),
};

deckRoutes.get(
    "/decks",
    zValidator("query", queryParamsSchema, validationHook),
    (c) => {
        const { page, limit, search, sort } = c.req.valid("query");

        // Preserve the existing case-insensitive, literal substring search.
        const filter = search
            ? sql`contains_ci(${decks.title}, ${search}) = 1`
            : undefined;

        const dateOrder =
            sort === "asc" ? asc(decks.date) : desc(decks.date);

        const data = db
            .select(deckFields)
            .from(decks)
            // Keep decks with no cards in the result.
            .leftJoin(cards, eq(cards.deckId, decks.id))
            .where(filter)
            .groupBy(decks.id)
            // Use ID as a tie-breaker when creation dates are equal.
            .orderBy(dateOrder, asc(decks.id))
            .limit(limit)
            .offset((page - 1) * limit)
            .all();

        // Count matching decks before applying pagination.
        const totalCount = db
            .select({ total: count() })
            .from(decks)
            .where(filter)
            .get()!.total;

        return c.json({
            success: true,
            message: "Decks retrieved successfully",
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

deckRoutes.get(
    "/decks/:id",
    zValidator("param", getDeckSchema, validationHook),
    (c) => {
        const { id } = c.req.valid("param");

        const deck = db
            .select(deckFields)
            .from(decks)
            .leftJoin(cards, eq(cards.deckId, decks.id))
            .where(eq(decks.id, id))
            .groupBy(decks.id)
            .get();

        if (!deck) {
            throw new HTTPException(404, {
                message: "Deck not found",
            });
        }

        return c.json({
            success: true,
            message: "Deck retrieved successfully",
            data: deck,
        });
    },
);

deckRoutes.post(
    "/decks",
    zValidator("json", createDeckSchema, validationHook),
    (c) => {
        const { title } = c.req.valid("json");

        // The server controls creation dates and generated IDs.
        const deck = db
            .insert(decks)
            .values({
                title,
                date: new Date(),
            })
            .returning()
            .get();

        return c.json(
            {
                success: true,
                message: "Deck created successfully",
                data: {
                    ...deck,
                    numberCards: 0,
                },
            },
            201,
        );
    },
);

deckRoutes.patch(
    "/decks/:id",
    zValidator("param", getDeckSchema, validationHook),
    zValidator("json", updateDeckSchema, validationHook),
    (c) => {
        const { id } = c.req.valid("param");
        const { title } = c.req.valid("json");

        // Updating the title preserves the original creation date.
        const deck = db
            .update(decks)
            .set({ title })
            .where(eq(decks.id, id))
            .returning()
            .get();

        if (!deck) {
            throw new HTTPException(404, {
                message: "Deck not found",
            });
        }

        const numberCards = db
            .select({ total: count() })
            .from(cards)
            .where(eq(cards.deckId, id))
            .get()!.total;

        return c.json({
            success: true,
            message: "Deck updated successfully",
            data: {
                ...deck,
                numberCards,
            },
        });
    },
);

deckRoutes.delete(
    "/decks/:id",
    zValidator("param", getDeckSchema, validationHook),
    (c) => {
        const { id } = c.req.valid("param");

        // The foreign key cascade also removes this deck's cards.
        const deck = db
            .delete(decks)
            .where(eq(decks.id, id))
            .returning()
            .get();

        if (!deck) {
            throw new HTTPException(404, {
                message: "Deck not found",
            });
        }

        return c.json({
            success: true,
            message: "Deck deleted successfully",
            data: {
                id: deck.id,
            },
        });
    },
);

export default deckRoutes;