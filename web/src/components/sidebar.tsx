import { House, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { setShowAddDeck } from "@/lib/store";

export default function Sidebar() {
  return (
    <aside className="flex flex-col items-end space-y-2 p-2">
      {/* These navigation icons are visible, but their pages are not built yet. */}
      <Button aria-label="Home" variant="ghost" size="icon">
        <House className="h-5 w-5" />
      </Button>
      <Button aria-label="Search" variant="ghost" size="icon">
        <Search className="h-5 w-5" />
      </Button>
      <Button
        aria-label="Add Deck"
        size="icon"
        onClick={() => setShowAddDeck(true)}
      >
        <Plus className="h-5 w-5" />
      </Button>
    </aside>
  );
}
