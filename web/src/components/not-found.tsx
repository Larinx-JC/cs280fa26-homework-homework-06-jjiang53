import { openPage } from "@nanostores/router";
import { Button } from "@/components/ui/button";
import { $router } from "@/lib/router";

export default function NotFound({
  message = "Page not found",
}) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="text-3xl font-bold">404</h1>
      <p>{message}</p>

      <Button
        onClick={() => openPage($router, "homepage")}
      >
        Back to home
      </Button>
    </main>
  );
}