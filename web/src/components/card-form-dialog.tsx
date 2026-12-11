import {
  useEffect,
  useId,
  useState,
  type FormEvent,
} from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface CardFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  heading: string;
  initialFront?: string;
  initialBack?: string;
  isPending: boolean;
  onSave: (front: string, back: string) => Promise<boolean>;
}

export default function CardFormDialog({
  open,
  onOpenChange,
  heading,
  initialFront = "",
  initialBack = "",
  isPending,
  onSave,
}: CardFormDialogProps) {
  const id = useId();
  const [front, setFront] = useState(initialFront);
  const [back, setBack] = useState(initialBack);

  useEffect(() => {
    // Reopening starts with saved values instead of an abandoned draft.
    if (open) {
      setFront(initialFront);
      setBack(initialBack);
    }
  }, [open, initialFront, initialBack]);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!front.trim() || !back.trim()) {
      toast.error("Front and back are required.");
      return;
    }

    // Preserve the draft when the server reports an error.
    if (await onSave(front, back)) {
      onOpenChange(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isPending) onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{heading}</DialogTitle>
          <DialogDescription>
            Enter a question and its answer.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="space-y-4"
        >
          <div className="space-y-2">
            <Label htmlFor={`${id}-front`}>Front</Label>
            <textarea
              id={`${id}-front`}
              required
              maxLength={500}
              rows={3}
              value={front}
              onChange={(event) =>
                setFront(event.target.value)
              }
              disabled={isPending}
              className="w-full rounded-md border bg-background p-3 text-sm"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor={`${id}-back`}>Back</Label>
            <textarea
              id={`${id}-back`}
              required
              maxLength={1000}
              rows={5}
              value={back}
              onChange={(event) =>
                setBack(event.target.value)
              }
              disabled={isPending}
              className="w-full rounded-md border bg-background p-3 text-sm"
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

            <Button
              type="submit"
              disabled={isPending}
            >
              {isPending ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}