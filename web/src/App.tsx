import { useEffect } from "react";
import { useStore } from "@nanostores/react";
import { $router } from "@/lib/router";
import { setShowAddDeck } from "@/lib/store";
import { setShowAddCard } from "@/lib/card-store";
import Feed from "./components/feed";
import Cards from "./components/cards";
import Sidebar from "./components/sidebar";
import NotFound from "./components/not-found";
import { Toaster } from "./components/ui/toaster";

export default function App() {
  const page = useStore($router);
  const route = page?.route;

  const deckId =
    page?.route === "deck"
      ? Number(page.params.deckId)
      : undefined;

  useEffect(() => {
    // Do not reopen an add dialog from the previous page.
    setShowAddDeck(false);
    setShowAddCard(false);
  }, [route, deckId]);

  if (!page) {
    return <NotFound />;
  }

  if (
    page.route === "deck" &&
    (deckId === undefined ||
      !Number.isSafeInteger(deckId) ||
      deckId <= 0)
  ) {
    return <NotFound message="Deck not found" />;
  }

  return (
    <div className="flex min-h-dvh">
      <div className="min-w-14 flex-1">
        <Sidebar deckId={deckId} />
      </div>

      <div className="mx-auto w-full max-w-md md:max-w-lg">
        {page.route === "homepage" && <Feed />}

        {/* Each deck gets fresh card state; pagination follows the URL. */}
        {page.route === "deck" &&
          deckId !== undefined && (
            <Cards key={deckId} deckId={deckId} />
          )}
      </div>

      <div className="min-w-14 flex-1" />
      <Toaster />
    </div>
  );
}