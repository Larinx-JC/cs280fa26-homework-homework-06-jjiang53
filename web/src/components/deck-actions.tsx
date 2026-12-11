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

export default function DeckActions({ deck }: { deck: Deck }) {
  // Keeping this state beside the deck ensures Edit opens the right dialog.
  const [editOpen, setEditOpen] = useState(false);
  const { deleteDeckById } = useMutationDecks();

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
          <DropdownMenuItem onSelect={() => setEditOpen(true)}>
            Edit
          </DropdownMenuItem>
          {/* The mutation hook removes the deck from view and handles API errors. */}
          <DropdownMenuItem
            className="text-destructive"
            onSelect={() => void deleteDeckById(deck.id)}
          >
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <EditDeckDialog deck={deck} open={editOpen} onOpenChange={setEditOpen} />
    </>
  );
}
