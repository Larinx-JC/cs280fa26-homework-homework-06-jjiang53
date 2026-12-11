import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/use-toast";

// Add and Edit share the same fields; their starting title and save action differ.
interface DeckFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  heading: string;
  initialTitle: string;
  isPending: boolean;
  onSave: (title: string) => Promise<boolean>;
}

export default function DeckFormDialog({
  open,
  onOpenChange,
  heading,
  initialTitle,
  isPending,
  onSave,
}: DeckFormDialogProps) {
  const [title, setTitle] = useState(initialTitle);
  const { toast } = useToast();

  useEffect(() => {
    // Reopening after Cancel should show a fresh draft, not the abandoned text.
    if (open) setTitle(initialTitle);
  }, [open, initialTitle]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Trim first so a title made only of spaces is treated as empty.
    const trimmedTitle = title.trim();

    if (!trimmedTitle) {
      toast({
        title: "Deck title is required",
        description: "Enter a title before saving.",
        variant: "destructive",
      });
      return;
    }

    // Leave the dialog open on an API error so the user can retry their draft.
    if (await onSave(trimmedTitle)) onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold">{heading}</DialogTitle>
          <DialogDescription>Give this deck a title.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div className="space-y-2">
            <Label htmlFor="deck-title">Title</Label>
            <Input
              id="deck-title"
              autoFocus
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Enter a deck title"
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isPending}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
