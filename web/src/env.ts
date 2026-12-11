// Use the local mock server when no URL is supplied in web/.env.
const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:3000";

export const API_URL = apiUrl.replace(/\/$/, "");
