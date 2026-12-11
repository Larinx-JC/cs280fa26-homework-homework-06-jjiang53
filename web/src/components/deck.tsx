import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { Deck as DeckType } from "@/data/types";
import DeckActions from "./deck-actions";

export default function Deck({ deck }: { deck: DeckType }) {
  // Deck is the app's collection of flashcards. shadcn Card is only its layout.
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-1.5">
            <CardTitle className="break-words">{deck.title}</CardTitle>
            <CardDescription>
              {deck.numberOfCards} {deck.numberOfCards === 1 ? "card" : "cards"}
            </CardDescription>
          </div>
          <DeckActions deck={deck} />
        </div>
      </CardHeader>
    </Card>
  );
}
