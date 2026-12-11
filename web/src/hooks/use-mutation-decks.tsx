import { useState } from "react";
import { createDeck, deleteDeck, updateDeck } from "@/data/api";
import type { Deck } from "@/data/types";
import {
  $decks,
  addDeck,
  removeDeck,
  replaceDeck,
  setDecks,
} from "@/lib/store";
import { useToast } from "@/components/ui/use-toast";

/** Keep API writes and store updates together, leaving the dialogs to handle input. */
export default function useMutationDecks() {
  // Each dialog can disable its own Save button while its request is in flight.
  const [isPending, setIsPending] = useState(false);
  const { toast } = useToast();

  function showError(title: string, error: unknown) {
    toast({
      title,
      description: error instanceof Error ? error.message : "Please try again.",
      variant: "destructive",
    });
  }

  async function addNewDeck(title: string): Promise<boolean> {
    setIsPending(true);
    try {
      // Use the server response because it contains the new deck's real ID.
      addDeck(await createDeck(title));
      return true;
    } catch (error) {
      showError("Could not create deck", error);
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
      // Wait for persistence before showing the changed title in the list.
      replaceDeck(await updateDeck(id, title));
      return true;
    } catch (error) {
      showError("Could not update deck", error);
      return false;
    } finally {
      setIsPending(false);
    }
  }

  async function deleteDeckById(id: Deck["id"]): Promise<void> {
    const previous = $decks.get();
    const index = previous.findIndex((deck) => deck.id === id);

    // Make the card disappear immediately, but remember where it was in case
    // the server cannot delete it.
    removeDeck(id);

    try {
      await deleteDeck(id);
    } catch (error) {
      if (index >= 0) {
        // Restore only this deck, preserving other changes made while we waited.
        const current = [...$decks.get()];
        current.splice(index, 0, previous[index]);
        setDecks(current);
      }
      showError("Could not delete deck", error);
    }
  }

  return {
    addNewDeck,
    updateDeckById,
    deleteDeckById,
    isPending,
  };
}
