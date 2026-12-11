import { API_URL } from "@/env";
import type { Deck } from "./types";

/**
 * Give every deck request the same error behavior. Components can show a useful
 * message without each one needing to understand fetch or HTTP status codes.
 */
async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body) headers.set("Content-Type", "application/json");

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers });
  } catch (error) {
    // An aborted list request is expected when its component unmounts.
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new Error("Cannot connect to the API. Is the mock server running?");
  }

  if (!response.ok) {
    throw new Error(`API request failed (${response.status}).`);
  }

  // DELETE responses often have no body, so there is nothing to parse.
  if (options.method === "DELETE" || response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export function fetchDecks(signal?: AbortSignal): Promise<Deck[]> {
  return request<Deck[]>("/decks", { signal });
}

export function createDeck(title: string): Promise<Deck> {
  // The server creates the ID; a new deck has no flashcards yet.
  return request<Deck>("/decks", {
    method: "POST",
    body: JSON.stringify({ title, numberOfCards: 0 }),
  });
}

export function updateDeck(id: Deck["id"], title: string): Promise<Deck> {
  return request<Deck>(`/decks/${encodeURIComponent(String(id))}`, {
    method: "PATCH",
    body: JSON.stringify({ title }),
  });
}

export function deleteDeck(id: Deck["id"]): Promise<void> {
  return request<void>(`/decks/${encodeURIComponent(String(id))}`, {
    method: "DELETE",
  });
}
