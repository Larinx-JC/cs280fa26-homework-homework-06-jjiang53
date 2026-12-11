import { useState } from "react";
import { Ellipsis } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Deck } from "@/data/types";
import useMutationDecks from "@/hooks/use-mutation-decks";
import EditDeckDialog from "./edit-deck-dialog";
import DeleteConfirmDialog from "./delete-confirm-dialog";

export default function DeckActions({
  deck,
}: {
  deck: Deck;
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const { deleteDeckById, isPending } =
    useMutationDecks();

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Actions for ${deck.title}`}
          >
            <Ellipsis className="h-5 w-5" />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end">
          <DropdownMenuItem
            onSelect={() => setEditOpen(true)}
          >
            Edit
          </DropdownMenuItem>

          <DropdownMenuItem
            className="text-destructive"
            onSelect={() => setDeleteOpen(true)}
          >
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <EditDeckDialog
        deck={deck}
        open={editOpen}
        onOpenChange={setEditOpen}
      />

      <DeleteConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete ${deck.title}?`}
        description="This will permanently remove the deck and all its cards."
        isPending={isPending}
        onConfirm={() => deleteDeckById(deck.id)}
      />
    </>
  );
}