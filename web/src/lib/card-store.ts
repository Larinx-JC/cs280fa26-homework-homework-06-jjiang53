import { atom } from "nanostores";

// Sidebar opens the form; the cards page renders it.
export const $showAddCard = atom(false);
export const $cardRefresh = atom(0);

// Enable adding cards only after the requested deck loads successfully.
export const $loadedDeckId = atom<number | null>(null);

export function setShowAddCard(show: boolean) {
  $showAddCard.set(show);
}

export function refreshCards() {
  $cardRefresh.set($cardRefresh.get() + 1);
}