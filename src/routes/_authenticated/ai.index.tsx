import { createFileRoute } from "@tanstack/react-router";
import { AiChat } from "@/components/AiChat";

export const Route = createFileRoute("/_authenticated/ai/")({
  head: () => ({
    meta: [
      { title: "ATFUN AI — your creative assistant" },
      { name: "description", content: "Ask questions, get captions and post ideas from ATFUN AI." },
      { property: "og:title", content: "ATFUN AI" },
      { property: "og:description", content: "Captions, post ideas and answers from ATFUN AI." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AiIndex,
});

function AiIndex() {
  const { userId } = Route.useRouteContext();
  return <AiChat userId={userId} threadId={null} />;
}

