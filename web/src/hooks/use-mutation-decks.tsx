import { useState } from "react";
import { toast } from "sonner";
import { createDeck, deleteDeck, updateDeck } from "@/data/api";
import type { Deck } from "@/data/types";
import { refreshDecks, setDeckPage } from "@/lib/store";

export default function useMutationDecks() {
  const [isPending, setIsPending] = useState(false);

  function showError(error: unknown) {
    toast.error(
      error instanceof Error
        ? error.message
        : "The request failed. Please try again.",
    );
  }

  async function addNewDeck(title: string): Promise<boolean> {
    setIsPending(true);

    try {
      const result = await createDeck(title);

      // Newest decks appear first, so return to the first page after adding.
      setDeckPage(1);
      refreshDecks();
      toast.success(result.message);

      return true;
    } catch (error) {
      showError(error);
      return false;
    } finally {
      setIsPending(false);
    }
  }

  async function updateDeckById(
    id: Deck["id"],
    title: string,
  ): Promise<boolean> {
    setIsPending(true);

    try {
      const result = await updateDeck(id, title);

      refreshDecks();
      toast.success(result.message);

      return true;
    } catch (error) {
      showError(error);
      return false;
    } finally {
      setIsPending(false);
    }
  }

  async function deleteDeckById(id: Deck["id"]): Promise<boolean> {
    setIsPending(true);

    try {
      const result = await deleteDeck(id);

      // Refetch so the server supplies the new total and fills the current page.
      refreshDecks();
      toast.success(result.message);

      return true;
    } catch (error) {
      showError(error);
      return false;
    } finally {
      setIsPending(false);
    }
  }

  return {
    addNewDeck,
    updateDeckById,
    deleteDeckById,
    isPending,
  };
}