import { Hono } from "hono";
import { cors } from "hono/cors";
import { HTTPException } from "hono/http-exception";
import cardRoutes from "./routes/card.js";
import deckRoutes from "./routes/deck.js";

const app = new Hono();

// Allow the React application to access the API from another origin.
app.use("*", cors({ origin: "*" }));

app.onError((error, c) => {
    // Handle expected HTTP errors, including missing resources and malformed JSON.
    if (error instanceof HTTPException && error.status < 500) {
        return c.json(
            {
                success: false,
                message: error.message,
                data: null,
            },
            error.status,
        );
    }

    // Log unexpected errors without exposing internal details to the client.
    console.error(error);

    return c.json(
        {
            success: false,
            message: "Internal server error",
            data: null,
        },
        500,
    );
});

// Handle URLs that do not match any API route.
app.notFound((c) =>
    c.json(
        {
            success: false,
            message: "Route not found",
            data: null,
        },
        404,
    ),
);

app.get("/", (c) =>
    c.json({
        success: true,
        message: "Flashcards API is running",
        data: null,
    }),
);

app.route("/", deckRoutes);
app.route("/", cardRoutes);

export default app;