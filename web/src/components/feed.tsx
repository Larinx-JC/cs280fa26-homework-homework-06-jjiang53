import AddDeckDialog from "./add-deck-dialog";
import Decks from "./decks";
import Header from "./header";

export default function Feed() {
  return (
    <main className="flex h-dvh w-full flex-col border-x">
      <Header />
      <Decks />
      <AddDeckDialog />
    </main>
  );
}
