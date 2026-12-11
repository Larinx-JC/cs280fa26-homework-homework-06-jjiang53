import { openPage } from "@nanostores/router";
import { Button } from "@/components/ui/button";
import { $router } from "@/lib/router";

export default function Header({
  deckTitle,
}: {
  deckTitle?: string;
}) {
  return (
    <header className="flex items-center justify-center gap-3 border-b p-2">
      <Button
        variant="link"
        onClick={() => openPage($router, "homepage")}
      >
        Decks
      </Button>

      {deckTitle && (
        <h1 className="min-w-0 break-words text-sm font-semibold">
          {deckTitle}
        </h1>
      )}
    </header>
  );
}