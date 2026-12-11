import { z } from "zod";

// URL parameters arrive as strings; convert them to safe positive integer values.
const positiveInteger = z.coerce
    .number()
    .int()
    .positive()
    .max(Number.MAX_SAFE_INTEGER);

// Object schemas discard unknown properties, such as a client-supplied primary key.
export const createDeckSchema = z.object({
    title: z
        .string()
        .min(1, "Title is required")
        .max(100, "Title must be 100 characters or fewer"),
});

// A deck update must provide its only editable field.
export const updateDeckSchema = createDeckSchema;

export const getDeckSchema = z.object({ id: positiveInteger });
export const getCardsSchema = z.object({ deckId: positiveInteger });
export const getCardSchema = z.object({
    deckId: positiveInteger,
    cardId: positiveInteger,
});

export const createCardSchema = z.object({
    front: z
        .string()
        .min(1, "Front is required")
        .max(500, "Front must be 500 characters or fewer"),
    back: z
        .string()
        .min(1, "Back is required")
        .max(500, "Back must be 500 characters or fewer"),
});

// PATCH accepts either side, but rejects a body with no editable fields.
export const updateCardSchema = createCardSchema
    .partial()
    .refine((value) => value.front !== undefined || value.back !== undefined, {
        message: "Provide at least one of front or back",
    });

// Defaults apply only when a parameter is absent; invalid provided values return 400.
export const queryParamsSchema = z
    .object({
        page: positiveInteger.default(1),
        limit: positiveInteger
            .max(100, "Limit must be 100 or fewer")
            .default(20),
        search: z.string().optional(),
    })
    // Keep the computed SQL offset within JavaScript's exact integer range.
    .refine(({ page, limit }) => Number.isSafeInteger((page - 1) * limit), {
        path: ["page"],
        message: "Requested page is too large",
    });
