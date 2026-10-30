import { createFileRoute } from "@tanstack/react-router";
import { AiChat } from "@/components/AiChat";

export const Route = createFileRoute("/_authenticated/ai/")({
  head: () => ({ meta: [{ title: "ATGRAM AI — your creative assistant" }, { name: "description", content: "Ask questions, get captions and post ideas from ATGRAM AI." }, { property: "og:title", content: "ATGRAM AI" }, { property: "og:description", content: "Captions, post ideas and answers from ATGRAM AI." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => <AiChat userId={Route.useRouteContext().userId} threadId={null} />,
});
