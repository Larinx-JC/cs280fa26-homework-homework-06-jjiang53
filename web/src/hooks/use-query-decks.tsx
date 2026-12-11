import { useEffect } from "react";
import { useStore } from "@nanostores/react";
import { fetchDecks } from "@/data/api";
import { $decks, $decksLoading, setDecks, setDecksLoading } from "@/lib/store";
import { useToast } from "@/components/ui/use-toast";

/** Load decks when the list appears and expose the shared Nanostore values. */
export default function useQueryDecks() {
  const decks = useStore($decks);
  const isLoading = useStore($decksLoading);
  const { toast } = useToast();

  useEffect(() => {
    // StrictMode may start this effect twice in development. Cancel the old
    // request so it cannot overwrite a newer result or show an old error.
    const controller = new AbortController();
    setDecksLoading(true);

    fetchDecks(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setDecks(result);
      })
      .catch((error: unknown) => {
        // A canceled request is routine; only real API failures need a toast.
        if (controller.signal.aborted) return;
        toast({
          title: "Could not load decks",
          description:
            error instanceof Error ? error.message : "Please try again.",
          variant: "destructive",
        });
      })
      .finally(() => {
        // An old request should not clear the loading state of a newer one.
        if (!controller.signal.aborted) setDecksLoading(false);
      });

    return () => controller.abort();
  }, [toast]);

  return { decks, isLoading };
}
