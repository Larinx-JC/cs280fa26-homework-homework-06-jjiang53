import { createRouter } from "@nanostores/router";

export const $router = createRouter({
  homepage: "/",
  deck: "/decks/:deckId",
});

// Read pagination from the URL so refresh and browser history preserve it.
export function getPageNumber(value?: string) {
  const page = Number(value ?? "1");
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
}

export function getPaginationPath(page: number) {
  const route = $router.get();
  const search = new URLSearchParams(route?.search);

  if (page === 1) {
    search.delete("page");
  } else {
    search.set("page", String(page));
  }

  const query = search.toString();
  return `${route?.path ?? "/"}${query ? `?${query}` : ""}${route?.hash ?? ""}`;
}

export function setPaginationPage(page: number, replace = false) {
  // Replace history when correcting a page removed by a deletion.
  $router.open(getPaginationPath(page), replace);
}