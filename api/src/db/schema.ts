import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

// SQLite generates IDs; title validation is handled by the Zod request schema.
export const decks = sqliteTable("decks", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    title: text("title").notNull(),
});

export const cards = sqliteTable(
    "cards",
    {
        id: integer("id").primaryKey({ autoIncrement: true }),
        front: text("front").notNull(),
        back: text("back").notNull(),
        // Many cards can reference one deck; removing that deck removes its cards.
        deckId: integer("deck_id")
            .notNull()
            .references(() => decks.id, { onDelete: "cascade" }),
    },
    // Card lists filter by deck_id, so indexing it avoids scanning unrelated cards.
    (table) => [index("cards_deck_id_idx").on(table.deckId)],
);
