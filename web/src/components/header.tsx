import { Button } from "@/components/ui/button";

const Header = () => {
  return (
    <div className="flex justify-center gap-3 p-1 border-b">
      <Button variant={"link"}>Decks</Button>
      {/* There are no individual flashcards to browse yet. */}
      <Button variant={"link"} disabled={true}>
        Cards
      </Button>
    </div>
  );
};

export default Header;
