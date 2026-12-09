import { createFileRoute } from "@tanstack/react-router";
import { Radio, BellRing } from "lucide-react";
import { ChatsHubNav } from "@/components/ChatsHubNav";

export const Route = createFileRoute("/_authenticated/channels")({
  head: () => ({ meta: [{ title: "Public Channels — ATFUN" }] }),
  component: PublicChannels,
});

function PublicChannels() {
  return (
    <div className="space-y-5 px-3 py-4 md:px-0">
      <ChatsHubNav />
      <header className="flex items-center gap-3">
        <Radio className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-2xl font-extrabold">Public Channels</h1>
          <p className="text-sm text-muted-foreground">Follow public broadcasts and updates.</p>
        </div>
      </header>
      <section className="rounded-2xl border-2 border-ink bg-card p-6 text-center shadow-pop">
        <BellRing className="mx-auto h-10 w-10 text-primary" />
        <h2 className="mt-3 text-lg font-bold">Public channels are being prepared</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Channel discovery, subscriptions, broadcast posts, comments and moderation are not
          connected yet. This section will appear here when the native channel system is ready.
        </p>
      </section>
    </div>
  );
}
