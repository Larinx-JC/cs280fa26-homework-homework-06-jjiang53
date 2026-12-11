import Feed from "./components/feed";
import Sidebar from "./components/sidebar";
import { Toaster } from "./components/ui/toaster";

export default function App() {
  return (
    <div className="flex min-h-dvh">
      <div className="min-w-14 flex-1">
        <Sidebar />
      </div>
      <div className="mx-auto w-full max-w-md md:max-w-lg">
        <Feed />
      </div>
      <div className="min-w-14 flex-1" />
      <Toaster />
    </div>
  );
}
