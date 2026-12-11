/** A deck returned by the API. Seeded IDs are numbers; newly created IDs may be strings. */
export interface Deck {
  id: string | number;
  title: string;
  numberOfCards: number;
}
