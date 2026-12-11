import { House, Plus } from "lucide-react";
import { useStore } from "@nanostores/react";
import { openPage } from "@nanostores/router";
import { Button } from "@/components/ui/button";
import { setShowAddDeck } from "@/lib/store";
import {
  $loadedDeckId,
  setShowAddCard,
} from "@/lib/card-store";
import { $router } from "@/lib/router";

export default function Sidebar({
  deckId,
}: {
  deckId?: number;
}) {
  const loadedDeckId = useStore($loadedDeckId);
  const onCardsPage = deckId !== undefined;

  return (
    <aside className="flex flex-col items-end space-y-2 p-2">
      <Button
        aria-label="Home"
        variant="ghost"
        size="icon"
        onClick={() => openPage($router, "homepage")}
      >
        <House className="h-5 w-5" />
      </Button>

      <Button
        aria-label={
          onCardsPage ? "Add Card" : "Add Deck"
        }
        size="icon"
        className={
          onCardsPage
            ? "bg-red-600 text-white hover:bg-red-700"
            : undefined
        }
        // Do not allow adding to a missing or still-loading deck.
        disabled={
          onCardsPage && loadedDeckId !== deckId
        }
        onClick={() => {
          if (onCardsPage) {
            setShowAddCard(true);
          } else {
            setShowAddDeck(true);
          }
        }}
      >
        <Plus className="h-5 w-5" />
      </Button>
    </aside>
  );
}