import { useStore } from "@nanostores/react";
import { $showAddDeck, setShowAddDeck } from "@/lib/store";
import useMutationDecks from "@/hooks/use-mutation-decks";
import DeckFormDialog from "./deck-form-dialog";

export default function AddDeckDialog() {
  // Sidebar changes this atom; the dialog subscribes here to open or close.
  const open = useStore($showAddDeck);
  const { addNewDeck, isPending } = useMutationDecks();

  return (
    <DeckFormDialog
      open={open}
      onOpenChange={setShowAddDeck}
      heading="Add Deck"
      initialTitle=""
      isPending={isPending}
      onSave={addNewDeck}
    />
  );
}
