import { eq } from "drizzle-orm";
import { connection, db } from "./index.js";
import { cards, decks } from "./schema.js";

// Fixed examples make local testing predictable: three decks with eight cards.
const sampleDecks = [
    {
        title: "JavaScript Basics",
        cards: [
            {
                front: "What does const declare?",
                back: "A block-scoped binding that cannot be reassigned.",
            },
            {
                front: "What is a Promise?",
                back: "An object representing the eventual completion or failure of an asynchronous operation.",
            },
            {
                front: "What does Array.map() return?",
                back: "A new array containing the result of calling a function on each element.",
            },
        ],
    },
    {
        title: "HTTP and REST",
        cards: [
            {
                front: "Which HTTP method creates a resource?",
                back: "POST.",
            },
            {
                front: "What does HTTP 404 mean?",
                back: "The requested resource was not found.",
            },
            {
                front: "Which HTTP method partially updates a resource?",
                back: "PATCH.",
            },
        ],
    },
    {
        title: "Database Fundamentals",
        cards: [
            {
                front: "What is a primary key?",
                back: "A value that uniquely identifies a row in a table.",
            },
            {
                front: "What is a foreign key?",
                back: "A reference to a key in another table that enforces a relationship.",
            },
        ],
    },
];

try {
    console.log("Seeding the database...");
    // Insert decks and their cards atomically; a failed insert rolls back this run.
    const added = db.transaction((tx) => {
        let deckCount = 0;
        let cardCount = 0;

        for (const sample of sampleDecks) {
            const existingDeck = tx
                .select({ id: decks.id })
                .from(decks)
                .where(eq(decks.title, sample.title))
                .get();

            // Skip an existing sample title without overwriting its edited cards.
            if (existingDeck) continue;

            const deck = tx
                .insert(decks)
                .values({ title: sample.title })
                .returning()
                .get();

            // Use the ID returned by SQLite rather than assuming a fixed deck ID.
            tx.insert(cards)
                .values(
                    sample.cards.map((card) => ({ ...card, deckId: deck.id })),
                )
                .run();

            deckCount++;
            cardCount += sample.cards.length;
        }

        return { decks: deckCount, cards: cardCount };
    });

    console.log(
        `Seed completed: added ${added.decks} decks and ${added.cards} cards.`,
    );
} catch (error) {
    console.error("Seeding failed. Run pnpm db:migrate first.", error);
    process.exitCode = 1;
} finally {
    connection.close();
}
