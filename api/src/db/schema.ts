import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const decks = sqliteTable("decks", {
    id: integer("id").primaryKey({ autoIncrement: true }),
    title: text("title").notNull(),
    // Store a SQLite timestamp and work with Date objects in TypeScript.
    date: integer("date", { mode: "timestamp" }),
});

export const cards = sqliteTable(
    "cards",
    {
        id: integer("id").primaryKey({ autoIncrement: true }),
        front: text("front").notNull(),
        back: text("back").notNull(),
        date: integer("date", { mode: "timestamp" }),
        // Deleting a deck also deletes the cards belonging to it.
        deckId: integer("deck_id")
            .notNull()
            .references(() => decks.id, { onDelete: "cascade" }),
    },
    // Card lists filter by deckId, so index this column for faster lookups.
    (table) => [index("cards_deck_id_idx").on(table.deckId)],
);