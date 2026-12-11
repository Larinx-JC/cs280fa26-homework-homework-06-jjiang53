import { Button } from "@/components/ui/button";
import useQueryDecks from "@/hooks/use-query-decks";
import { refreshDecks } from "@/lib/store";
import Deck from "./deck";
import Pagination from "./pagination";

export default function Decks() {
  const { decks, meta, page, isLoading, error } = useQueryDecks();

  // Empty lists display 0-0 instead of an invalid range such as 1-0.
  const start =
    meta.totalCount === 0 ? 0 : (meta.page - 1) * meta.limit + 1;
  const end =
    meta.totalCount === 0 ? 0 : start + decks.length - 1;

  return (
    <section
      aria-label="Deck list"
      className="flex min-h-0 flex-1 flex-col"
    >
      <div
        className="border-b p-4 text-sm text-muted-foreground"
        aria-live="polite"
      >
        {isLoading
          ? "Loading decks..."
          : error
            ? "Could not load decks"
            : `${start}-${end} of ${meta.totalCount} decks`}
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {isLoading ? (
          <p role="status" className="text-sm text-muted-foreground">
            Loading...
          </p>
        ) : error ? (
          <div role="alert" className="space-y-3">
            <p className="text-sm text-destructive">{error}</p>
            <Button
              type="button"
              variant="outline"
              onClick={refreshDecks}
            >
              Try again
            </Button>
          </div>
        ) : decks.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No decks to display. Use the add button to create one.
          </p>
        ) : (
          decks.map((deck) => <Deck key={deck.id} deck={deck} />)
        )}
      </div>

      {/* Show navigation only when the displayed result is ready. */}
      {!isLoading && !error && meta.totalPages > 0 && (
        <footer className="border-t p-4">
          <Pagination
            page={page}
            totalPages={meta.totalPages}
          />
        </footer>
      )}
    </section>
  );
}
