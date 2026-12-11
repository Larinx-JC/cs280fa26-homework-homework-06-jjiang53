import { toast as sonnerToast } from "sonner";

// The app uses one small error API while Sonner handles the visual notification.
interface ToastOptions {
  title: string;
  description?: string;
  variant?: "default" | "destructive";
}

function showToast({ title, description, variant }: ToastOptions) {
  if (variant === "destructive") {
    sonnerToast.error(title, { description });
  } else {
    sonnerToast(title, { description });
  }
}

export function useToast() {
  return { toast: showToast };
}
