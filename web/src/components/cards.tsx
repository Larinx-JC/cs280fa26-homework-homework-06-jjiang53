import { useStore } from "@nanostores/react";
import { Button } from "@/components/ui/button";
import useQueryCards from "@/hooks/use-query-cards";
import useMutationCards from "@/hooks/use-mutation-cards";
import {
  $showAddCard,
  refreshCards,
  setShowAddCard,
} from "@/lib/card-store";
import Header from "./header";
import Flashcard from "./flashcard";
import Pagination from "./pagination";
import CardFormDialog from "./card-form-dialog";
import NotFound from "./not-found";

export default function Cards({
  deckId,
}: {
  deckId: number;
}) {
  const {
    deck,
    cards,
    page,
    setPage,
    meta,
    isLoading,
    error,
    notFound,
  } = useQueryCards(deckId);

  const { addNewCard, isPending } =
    useMutationCards(deckId);
  const addOpen = useStore($showAddCard);

  if (notFound) {
    return <NotFound message="Deck not found" />;
  }

  const start =
    meta.totalCount === 0
      ? 0
      : (meta.page - 1) * meta.limit + 1;
  const end =
    meta.totalCount === 0
      ? 0
      : start + cards.length - 1;

  return (
    <main className="flex h-dvh w-full flex-col border-x">
      <Header deckTitle={deck?.title ?? "Cards"} />

      <div
        className="border-b p-4 text-sm text-muted-foreground"
        aria-live="polite"
      >
        {isLoading
          ? "Loading cards..."
          : error
            ? "Could not load cards"
            : `${start}-${end} of ${meta.totalCount} cards`}
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        {isLoading ? (
          <p role="status">Loading...</p>
        ) : error ? (
          <div role="alert" className="space-y-3">
            <p className="text-destructive">{error}</p>
            <Button
              variant="outline"
              onClick={refreshCards}
            >
              Try again
            </Button>
          </div>
        ) : cards.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No cards to display. Use the red add button
            to create one.
          </p>
        ) : (
          cards.map((card) => (
            <Flashcard key={card.id} card={card} />
          ))
        )}
      </div>

      {!isLoading &&
        !error &&
        meta.totalPages > 0 && (
          <footer className="border-t p-4">
            <Pagination
              page={page}
              totalPages={meta.totalPages}
            />
          </footer>
        )}

      <CardFormDialog
        open={addOpen}
        onOpenChange={setShowAddCard}
        heading="Add Card"
        isPending={isPending}
        onSave={async (front, back) => {
          const saved = await addNewCard(front, back);

          // New cards appear first because the list sorts newest first.
          if (saved) setPage(1);

          return saved;
        }}
      />
    </main>
  );
}