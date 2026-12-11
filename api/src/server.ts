import { serve } from "@hono/node-server";
import app from "./app.js";

// The Node adapter listens for HTTP requests; app.ts owns routing and error handling.
serve(
    {
        fetch: app.fetch,
        port: 3000,
    },
    (info) => {
        console.log(`Server is running on http://localhost:${info.port}`);
    },
);
