import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import cardRoutes from "./routes/card.js";
import deckRoutes from "./routes/deck.js";

const app = new Hono();

// Route handlers throw HTTPException for expected failures such as missing records.
app.onError((error, c) => {
    if (error instanceof HTTPException && error.status < 500) {
        return c.json({ error: error.message }, error.status);
    }

    // Keep internal error details in the server log, not the response.
    console.error(error);
    return c.json({ error: "Internal server error" }, 500);
});

// An unmatched URL is separate from a valid route whose database record is missing.
app.notFound((c) => c.json({ error: "Route not found" }, 404));

app.get("/", (c) => {
    return c.json({ message: "Flashcards API" });
});

// Routers define complete paths; mounting at / avoids repeating the /decks prefix.
app.route("/", deckRoutes);
app.route("/", cardRoutes);

export default app;
