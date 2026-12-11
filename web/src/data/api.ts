import { API_URL } from "@/env";
import type { ApiResponse, Deck, Flashcard} from "./types";

// Keep the HTTP status available for later handling of missing resources.
export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<ApiResponse<T>> {
  const headers = new Headers(options.headers);

  if (options.body) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
    });
  } catch (error) {
    // Canceled requests should not become visible network errors.
    if (options.signal?.aborted) {
      throw error;
    }

    throw new Error("Cannot connect to the API. Check that the server is running.");
  }

  let result: ApiResponse<T>;

  try {
    result = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new ApiError(
      "The API returned an invalid response.",
      response.status,
    );
  }

  // Relay the server's validation or resource error to the user.
  if (!response.ok || !result.success) {
    throw new ApiError(
      result.message || "The request failed. Please try again.",
      response.status,
    );
  }

  return result;
}

export function fetchDecks(page = 1, signal?: AbortSignal) {
  const query = new URLSearchParams({
    page: String(page),
    limit: "10",
    sort: "desc",
  });

  return request<Deck[]>(`/decks?${query}`, { signal });
}

export function createDeck(title: string) {
  // The API supplies the ID, creation date, and card count.
  return request<Deck>("/decks", {
    method: "POST",
    body: JSON.stringify({ title }),
  });
}

export function updateDeck(id: Deck["id"], title: string) {
  return request<Deck>(`/decks/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ title }),
  });
}

export function deleteDeck(id: Deck["id"]) {
  return request<{ id: number }>(`/decks/${id}`, {
    method: "DELETE",
  });
}

export function fetchDeck(deckId: number, signal?: AbortSignal) {
  return request<Deck>(`/decks/${deckId}`, { signal });
}

export function fetchCards(
  deckId: number,
  page: number,
  signal?: AbortSignal,
) {
  const query = new URLSearchParams({
    page: String(page),
    limit: "10",
    sort: "desc",
  });

  return request<Flashcard[]>(`/decks/${deckId}/cards?${query}`, {
    signal,
  });
}

export function createCard(
  deckId: number,
  front: string,
  back: string,
) {
  return request<Flashcard>(`/decks/${deckId}/cards`, {
    method: "POST",
    body: JSON.stringify({ front, back }),
  });
}

export function updateCard(
  deckId: number,
  cardId: number,
  front: string,
  back: string,
) {
  return request<Flashcard>(`/decks/${deckId}/cards/${cardId}`, {
    method: "PATCH",
    body: JSON.stringify({ front, back }),
  });
}

export function deleteCard(deckId: number, cardId: number) {
  return request<{ id: number }>(
    `/decks/${deckId}/cards/${cardId}`,
    {
      method: "DELETE",
    },
  );
}