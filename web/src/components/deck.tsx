import { openPage } from "@nanostores/router";
import {
  Card,
  CardHeader,
} from "@/components/ui/card";
import type { Deck as DeckType } from "@/data/types";
import { $router } from "@/lib/router";
import DeckActions from "./deck-actions";

export default function Deck({
  deck,
}: {
  deck: DeckType;
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3">
          <button
            type="button"
            className="min-w-0 flex-1 space-y-1.5 text-left"
            onClick={() =>
              openPage($router, "deck", {
                deckId: String(deck.id),
              })
            }
          >
            <span className="block break-words font-semibold">
              {deck.title}
            </span>

            <span className="block text-sm text-muted-foreground">
              {deck.numberCards}{" "}
              {deck.numberCards === 1
                ? "card"
                : "cards"}
            </span>

            <span className="block text-sm text-muted-foreground">
              Created:{" "}
              {deck.date ? (
                <time dateTime={deck.date}>
                  {new Date(
                    deck.date,
                  ).toLocaleDateString()}
                </time>
              ) : (
                "Unknown"
              )}
            </span>
          </button>

          {/* Keep actions outside the navigation button. */}
          <DeckActions deck={deck} />
        </div>
      </CardHeader>
    </Card>
  );
}