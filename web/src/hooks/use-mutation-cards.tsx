import { useState } from "react";
import { toast } from "sonner";
import {
  createCard,
  deleteCard,
  updateCard,
} from "@/data/api";
import { refreshCards } from "@/lib/card-store";
import { refreshDecks } from "@/lib/store";

export default function useMutationCards(deckId: number) {
  const [isPending, setIsPending] = useState(false);

  // All card mutations share the same error and refresh behavior.
  async function runMutation(
    action: () => Promise<{ message: string }>,
  ): Promise<boolean> {
    setIsPending(true);

    try {
      const result = await action();

      refreshCards();
      // Card changes can also change the count shown on the homepage.
      refreshDecks();
      toast.success(result.message);

      return true;
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "The request failed.",
      );

      return false;
    } finally {
      setIsPending(false);
    }
  }

  return {
    isPending,

    addNewCard: (front: string, back: string) =>
      runMutation(() => createCard(deckId, front, back)),

    updateCardById: (
      cardId: number,
      front: string,
      back: string,
    ) =>
      runMutation(() =>
        updateCard(deckId, cardId, front, back),
      ),

    deleteCardById: (cardId: number) =>
      runMutation(() => deleteCard(deckId, cardId)),
  };
}