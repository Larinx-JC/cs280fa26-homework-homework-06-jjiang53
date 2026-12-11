import { faker } from "@faker-js/faker";
import { eq } from "drizzle-orm";
import { connection, db } from "./index.js";
import { cards, decks } from "./schema.js";

// Different topics provide recognizable keywords for search testing.
const topics = [
    "JavaScript",
    "React",
    "TypeScript",
    "Hono",
    "SQLite",
    "Drizzle",
    "HTML",
    "CSS",
    "HTTP",
    "REST",
    "Git",
    "Node",
    "Zod",
    "Testing",
    "Empty",
];

try {
    console.log("Seeding the database...");

    // Roll back this batch if an insert fails, avoiding partially seeded data.
    const added = db.transaction((tx) => {
        let deckCount = 0;
        let cardCount = 0;

        for (const topic of topics) {
            // Sample titles contain only letters and spaces.
            const title = `${topic} Practice`;

            const existingDeck = tx
                .select({ id: decks.id })
                .from(decks)
                .where(eq(decks.title, title))
                .get();

            // Keep existing decks and skip duplicate sample titles on reruns.
            if (existingDeck) {
                continue;
            }

            // Vary deck dates so ascending and descending sorts can be tested.
            const deckDate = faker.date.recent({ days: 30 });

            const deck = tx
                .insert(decks)
                .values({
                    title,
                    date: deckDate,
                })
                .returning()
                .get();

            deckCount++;

            // Twelve cards allow pagination testing at ten cards per page.
            // Keep one deck empty to test the frontend's empty state.
            const numberOfCards = topic === "Empty" ? 0 : 12;

            for (let j = 0; j < numberOfCards; j++) {
                tx.insert(cards)
                    .values({
                        // Use the generated ID rather than assuming a fixed ID.
                        deckId: deck.id,
                        front: `${topic} question ${j + 1}: ${faker.lorem.sentence()}`,
                        back: `${topic} answer ${j + 1}: ${faker.lorem.sentence({
                            min: 5,
                            max: 15,
                        })}`,
                        // Give cards distinct dates after their deck's creation.
                        date: new Date(
                            deckDate.getTime() + (j + 1) * 1000,
                        ),
                    })
                    .run();

                cardCount++;
            }
        }

        return {
            decks: deckCount,
            cards: cardCount,
        };
    });

    console.log(
        `Seed completed: added ${added.decks} decks and ${added.cards} cards.`,
    );
} catch (error) {
    console.error("Seeding failed:", error);
    // Report failure to the terminal or any script running this command.
    process.exitCode = 1;
} finally {
    // Close the database connection whether seeding succeeds or fails.
    connection.close();
}