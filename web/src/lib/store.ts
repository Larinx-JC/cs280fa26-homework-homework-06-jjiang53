import { atom } from "nanostores";
import type { Deck } from "@/data/types";

/**
 * Keep the deck list in one place. Fetching and editing hooks update these atoms,
 * and every mounted deck component sees the new value right away.
 */
export const $decks = atom<Deck[]>([]);
export const $decksLoading = atom(true);
// The add button is in Sidebar, while its dialog is rendered inside Feed.
export const $showAddDeck = atom(false);

export function setDecks(decks: Deck[]) {
  $decks.set(decks);
}

export function setDecksLoading(loading: boolean) {
  $decksLoading.set(loading);
}

export function addDeck(deck: Deck) {
  // Put the newest deck first so it is visible without scrolling.
  $decks.set([deck, ...$decks.get()]);
}

export function replaceDeck(deck: Deck) {
  // Replace just the edited deck; the other entries keep their current values.
  $decks.set(
    $decks.get().map((current) => (current.id === deck.id ? deck : current)),
  );
}

export function removeDeck(id: Deck["id"]) {
  $decks.set($decks.get().filter((deck) => deck.id !== id));
}

export function setShowAddDeck(show: boolean) {
  $showAddDeck.set(show);
}
