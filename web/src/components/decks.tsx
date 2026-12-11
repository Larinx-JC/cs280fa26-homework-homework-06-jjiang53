import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import useQueryDecks from "@/hooks/use-query-decks";
import Deck from "./deck";

export default function Decks() {
  // The hook supplies both the API result and the loading state used below.
  const { decks, isLoading } = useQueryDecks();

  if (isLoading) {
    return (
      <div className="space-y-4 p-4">
        {[1, 2, 3].map((item) => (
          <Card key={item}>
            <CardHeader className="space-y-3">
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-1/4" />
            </CardHeader>
          </Card>
        ))}
      </div>
    );
  }

  if (decks.length === 0) {
    return (
      <div className="p-4">
        <Card>
          <CardContent className="py-6 text-sm text-muted-foreground">
            No decks yet. Use the add button to create one.
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex-1 space-y-4 overflow-y-auto p-4">
      {decks.map((deck) => (
        <Deck key={deck.id} deck={deck} />
      ))}
    </div>
  );
}
