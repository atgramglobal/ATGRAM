import { createFileRoute } from "@tanstack/react-router";
import { AiChat } from "@/components/AiChat";

export const Route = createFileRoute("/_authenticated/ai/$threadId")({
  head: () => ({ meta: [{ title: "Chat — ATGRAM AI" }, { name: "description", content: "Your saved ATGRAM AI conversation." }, { property: "og:title", content: "Chat — ATGRAM AI" }, { property: "og:description", content: "Your saved ATGRAM AI conversation." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: Thread,
});

function Thread() {
  const { threadId } = Route.useParams();
  const { userId } = Route.useRouteContext();
  return <AiChat key={threadId} userId={userId} threadId={threadId} />;
}
