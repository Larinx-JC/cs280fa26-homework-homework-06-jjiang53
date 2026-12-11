// SQLite generates numeric IDs. Dates arrive as JSON strings.
export interface Deck {
  id: number;
  title: string;
  date: string | null;
  numberCards: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  totalPages: number;
  totalCount: number;
}

// Shared response format used by the Hono API.
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: PaginationMeta;
}

// An individual flashcard returned by the API.
export interface Flashcard {
  id: number;
  deckId: number;
  front: string;
  back: string;
  date: string | null;
}