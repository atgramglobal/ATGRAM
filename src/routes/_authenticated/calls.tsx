import { createFileRoute } from "@tanstack/react-router";
import { Phone, Video, Mic } from "lucide-react";
import { ChatsHubNav } from "@/components/ChatsHubNav";

export const Route = createFileRoute("/_authenticated/calls")({
  head: () => ({
    meta: [
      { title: "Voice & Video Calls — ATFUN" },
      { name: "description", content: "Voice and video calling on ATFUN." },
      { property: "og:title", content: "Voice & Video Calls — ATFUN" },
      { property: "og:description", content: "Voice and video calling on ATFUN." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Calls,
});

function Calls() {
  return (
    <div className="space-y-5 px-3 pb-[calc(80px+env(safe-area-inset-bottom))] pt-4 md:px-0">
      <ChatsHubNav title="AUDIO & VIDEO CALLS" icon={Phone} />
      <header className="flex items-center gap-3">
        
        <div>
          <h1 className="text-2xl font-extrabold">Calls</h1>
          <p className="text-sm text-muted-foreground">Voice and video calls on ATFUN.</p>
        </div>
      </header>
      <section className="rounded-2xl border-2 border-ink bg-card p-6 text-center shadow-pop">
        <div className="flex justify-center gap-4 text-primary">
          <Mic className="h-9 w-9" />
          <Video className="h-9 w-9" />
        </div>
        <h2 className="mt-3 text-lg font-bold">Calling is not available yet</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Voice and video calling need a supported real-time calling provider and permission
          handling. No call will be started until those services are configured.
        </p>
      </section>
    </div>
  );
}
