import type { Deck } from "@/data/types";
import useMutationDecks from "@/hooks/use-mutation-decks";
import DeckFormDialog from "./deck-form-dialog";

interface EditDeckDialogProps {
  deck: Deck;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function EditDeckDialog({
  deck,
  open,
  onOpenChange,
}: EditDeckDialogProps) {
  // Pass the selected deck into the shared form, then persist its new title.
  const { updateDeckById, isPending } = useMutationDecks();

  return (
    <DeckFormDialog
      open={open}
      onOpenChange={onOpenChange}
      heading="Edit Deck"
      initialTitle={deck.title}
      isPending={isPending}
      onSave={(title) => updateDeckById(deck.id, title)}
    />
  );
}
