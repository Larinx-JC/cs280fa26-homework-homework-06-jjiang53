import { atom } from "nanostores";
import { $router, setPaginationPage } from "./router";
import type { Deck, PaginationMeta } from "@/data/types";

export const $decks = atom<Deck[]>([]);

export const $deckMeta = atom<PaginationMeta>({
  page: 1,
  limit: 10,
  totalPages: 0,
  totalCount: 0,
});

// Changing this value tells the query hook to fetch the current page again.
export const $deckRefresh = atom(0);

// Sidebar opens the dialog, while Feed renders it.
export const $showAddDeck = atom(false);

export function setDecks(decks: Deck[]) {
  $decks.set(decks);
}

export function setDeckMeta(meta: PaginationMeta) {
  $deckMeta.set(meta);
}

export function setDeckPage(page: number, replace = false) {
  // A completed homepage request should not navigate away from another page.
  if ($router.get()?.route === "homepage") {
    setPaginationPage(page, replace);
  }
}

export function refreshDecks() {
  $deckRefresh.set($deckRefresh.get() + 1);
}

export function setShowAddDeck(show: boolean) {
  $showAddDeck.set(show);
}