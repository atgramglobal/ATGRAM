import { createFileRoute } from "@tanstack/react-router";
import { AiChat } from "@/components/AiChat";

export const Route = createFileRoute("/_authenticated/ai/$threadId")({
  head: () => ({
    meta: [
      { title: "Chat — ATFUN AI" },
      { name: "description", content: "Your saved ATFUN AI conversation." },
      { property: "og:title", content: "Chat — ATFUN AI" },
      { property: "og:description", content: "Your saved ATFUN AI conversation." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Thread,
});

function Thread() {
  const { threadId } = Route.useParams();
  const { userId } = Route.useRouteContext();
  return <AiChat key={threadId} userId={userId} threadId={threadId} />;
}
