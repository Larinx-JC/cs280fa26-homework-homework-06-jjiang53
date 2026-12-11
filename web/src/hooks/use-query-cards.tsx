import { useEffect, useState } from "react";
import { useStore } from "@nanostores/react";
import { ApiError, fetchCards, fetchDeck } from "@/data/api";
import { $router, getPageNumber, setPaginationPage } from "@/lib/router";
import type {
  Deck,
  Flashcard,
  PaginationMeta,
} from "@/data/types";
import {
  $cardRefresh,
  $loadedDeckId,
} from "@/lib/card-store";

export default function useQueryCards(deckId: number) {
  const refresh = useStore($cardRefresh);

  const [deck, setDeck] = useState<Deck | null>(null);
  const [cards, setCards] = useState<Flashcard[]>([]);
  const route = useStore($router);
  const page = getPageNumber(route?.search.page);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    totalPages: 0,
    totalCount: 0,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCards() {
      setIsLoading(true);
      setError(null);
      setNotFound(false);
      $loadedDeckId.set(null);

      try {
        // Load the deck information and its card list together.
        const [deckResult, cardResult] = await Promise.all([
          fetchDeck(deckId, controller.signal),
          fetchCards(deckId, page, controller.signal),
        ]);

        if (controller.signal.aborted) return;

        if (!cardResult.meta) {
          throw new Error(
            "The API response is missing pagination information.",
          );
        }

        // Deleting the last card on a page may reduce the page count.
        const lastPage = Math.max(
          1,
          cardResult.meta.totalPages,
        );

        if (page > lastPage) {
          setPaginationPage(lastPage, true);
          return;
        }

        setDeck(deckResult.data);
        setCards(cardResult.data);
        setMeta(cardResult.meta);
        $loadedDeckId.set(deckId);
      } catch (error) {
        if (controller.signal.aborted) return;

        if (error instanceof ApiError && error.status === 404) {
          setNotFound(true);
        } else {
          setError(
            error instanceof Error
              ? error.message
              : "Could not load cards.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadCards();

    // Ignore responses from a page that the user has already left.
    return () => {
      controller.abort();
      $loadedDeckId.set(null);
    };
  }, [deckId, page, refresh]);

  return {
    deck,
    cards,
    page,
    setPage: setPaginationPage,
    meta,
    isLoading,
    error,
    notFound,
  };
}