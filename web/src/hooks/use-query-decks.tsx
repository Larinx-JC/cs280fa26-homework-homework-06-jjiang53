import { useEffect, useState } from "react";
import { useStore } from "@nanostores/react";
import { fetchDecks } from "@/data/api";
import { $router, getPageNumber } from "@/lib/router";
import {
  $decks,
  $deckMeta,
  $deckRefresh,
  setDecks,
  setDeckMeta,
  setDeckPage,
} from "@/lib/store";

export default function useQueryDecks() {
  const decks = useStore($decks);
  const meta = useStore($deckMeta);
  const route = useStore($router);
  const page = getPageNumber(route?.search.page);
  const refresh = useStore($deckRefresh);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadDecks() {
      setIsLoading(true);
      setError(null);

      try {
        const result = await fetchDecks(page, controller.signal);

        // Ignore results from an old page or an unmounted component.
        if (controller.signal.aborted) return;

        if (!result.meta) {
          throw new Error("The API response is missing pagination information.");
        }

        // Deleting the last item on a page may reduce the total page count.
        const lastPage = Math.max(1, result.meta.totalPages);

        if (page > lastPage) {
          setDeckPage(lastPage, true);
          return;
        }

        setDecks(result.data);
        setDeckMeta(result.meta);
      } catch (error) {
        if (controller.signal.aborted) return;

        setError(
          error instanceof Error
            ? error.message
            : "Could not load decks. Please try again.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadDecks();

    // Cancel the previous request when the page changes or the list unmounts.
    return () => controller.abort();
  }, [page, refresh]);

  return {
    decks,
    meta,
    page,
    isLoading,
    error,
  };
}
