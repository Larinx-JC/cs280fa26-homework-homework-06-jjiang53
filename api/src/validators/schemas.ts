import { z } from "zod";

// Convert URL parameters to positive integers within JavaScript's safe range.
const positiveInteger = z.coerce
    .number()
    .int()
    .positive()
    .max(Number.MAX_SAFE_INTEGER);

export const createDeckSchema = z.object({
    title: z
        .string()
        .min(1, "Title is required")
        .max(100, "Title must be 100 characters or fewer")
        .regex(
            /^[A-Za-z0-9 ]+$/,
            "Title may only contain letters, numbers, and spaces",
        )
        // A title containing only spaces is also considered empty.
        .refine((title) => title.trim().length > 0, {
            message: "Title is required",
        }),
});

export const updateDeckSchema = createDeckSchema;

export const getDeckSchema = z.object({
    id: positiveInteger,
});

export const getCardsSchema = z.object({
    deckId: positiveInteger,
});

export const getCardSchema = z.object({
    deckId: positiveInteger,
    cardId: positiveInteger,
});

export const createCardSchema = z.object({
    front: z
        .string()
        .min(1, "Front is required")
        .max(500, "Front must be 500 characters or fewer")
        .refine((front) => front.trim().length > 0, {
            message: "Front is required",
        }),
    back: z
        .string()
        .min(1, "Back is required")
        .max(1000, "Back must be 1000 characters or fewer")
        .refine((back) => back.trim().length > 0, {
            message: "Back is required",
        }),
});

// Allow editing either side, but reject an update with no editable fields.
export const updateCardSchema = createCardSchema
    .partial()
    .refine((value) => value.front !== undefined || value.back !== undefined, {
        message: "Provide at least one of front or back",
    });

export const queryParamsSchema = z
    .object({
        page: positiveInteger.default(1),
        limit: positiveInteger
            .max(100, "Limit must be 100 or fewer")
            .default(10),
        search: z.string().optional(),
        sort: z.enum(["asc", "desc"]).optional(),
    })
    // Prevent an extremely large page from producing an unsafe SQL offset.
    .refine(({ page, limit }) => Number.isSafeInteger((page - 1) * limit), {
        path: ["page"],
        message: "Requested page is too large",
    });