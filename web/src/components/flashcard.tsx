import { useState } from "react";
import type { Flashcard as FlashcardType } from "@/data/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import useMutationCards from "@/hooks/use-mutation-cards";
import CardFormDialog from "./card-form-dialog";
import DeleteConfirmDialog from "./delete-confirm-dialog";

export default function Flashcard({
  card,
}: {
  card: FlashcardType;
}) {
  const [flipped, setFlipped] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const {
    updateCardById,
    deleteCardById,
    isPending,
  } = useMutationCards(card.deckId);

  return (
    <>
      <Card className="overflow-hidden">
        <button
          type="button"
          className="block w-full space-y-3 p-5 text-left"
          aria-label={
            flipped ? "Show question" : "Show answer"
          }
          aria-pressed={flipped}
          onClick={() => setFlipped(!flipped)}
        >
          <span className="block text-xs text-muted-foreground">
            {flipped ? "Back" : "Front"} · Click to flip
          </span>

          <span className="block whitespace-pre-wrap break-words">
            {flipped ? card.back : card.front}
          </span>
        </button>

        {/* Separate actions prevent editing or deleting from flipping the card. */}
        <div className="flex justify-end gap-2 border-t p-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setEditOpen(true)}
          >
            Edit
          </Button>

          <Button
            variant="destructive"
            size="sm"
            onClick={() => setDeleteOpen(true)}
          >
            Delete
          </Button>
        </div>
      </Card>

      <CardFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        heading="Edit Card"
        initialFront={card.front}
        initialBack={card.back}
        isPending={isPending}
        onSave={(front, back) =>
          updateCardById(card.id, front, back)
        }
      />

      <DeleteConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete this card?"
        description="This will permanently remove this card."
        isPending={isPending}
        onConfirm={() => deleteCardById(card.id)}
      />
    </>
  );
}