import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useMe } from "@/lib/atfun";

export const Route = createFileRoute("/_authenticated/founder-command-center")({
  component: FounderCommandCenter,
});

function FounderCommandCenter() {
  const { data: me, isLoading } = useMe();
  const isFounderAccount = me?.username?.toLowerCase() === "atfun";

  if (isLoading) return <div className="min-h-[60vh] bg-background" />;
  if (!isFounderAccount) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-6 text-center">
        <p className="text-base font-bold">Switch to the @atfun account to open this workspace.</p>
      </div>
    );
  }

  return (
    <main className="fixed inset-0 z-[1200] flex h-[100dvh] flex-col overflow-hidden bg-background text-foreground">
      <header className="z-10 flex h-[calc(56px+env(safe-area-inset-top))] shrink-0 items-end bg-blue-700 px-3 pb-3 pt-[env(safe-area-inset-top)] text-white shadow-md">
        <div className="relative flex h-10 w-full items-center justify-center">
          <Link
            to="/feed"
            aria-label="Back"
            className="absolute left-0 flex h-10 w-10 items-center justify-center rounded-md hover:bg-white/15"
          >
            <ArrowLeft className="h-6 w-6" strokeWidth={3} />
          </Link>
          <h1 className="text-center text-base font-black tracking-wide">FOUNDER COMMAND CENTER</h1>
        </div>
      </header>
      <section
        aria-label="Founder Command Center workspace"
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-background"
      />
      <footer
        aria-label="Blank bottom navigation bar"
        className="h-[calc(56px+env(safe-area-inset-bottom))] shrink-0 bg-blue-700 pb-[env(safe-area-inset-bottom)]"
      />
    </main>
  );
}
