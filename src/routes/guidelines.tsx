import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/LegalPage";

export const Route = createFileRoute("/guidelines")({
  head: () => ({
    meta: [
      { title: "Community guidelines — ATFUN" },
      {
        name: "description",
        content: "The rules that keep ATFUN safe, respectful and fun for everyone.",
      },
      { property: "og:title", content: "ATFUN community guidelines" },
      {
        property: "og:description",
        content: "The rules that keep ATFUN safe, respectful and fun for everyone.",
      },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Guidelines,
});

function Guidelines() {
  return (
    <LegalPage title="Community guidelines" updated="October 2026">
      <p>
        ATFUN is a place to connect, create and discover. These rules apply to posts, comments,
        messages, profiles and channels.
      </p>
      <h2>Be respectful</h2>
      <ul>
        <li>No harassment, bullying, threats or hate based on identity.</li>
        <li>Don't share someone's private information without permission.</li>
      </ul>
      <h2>Be authentic</h2>
      <ul>
        <li>Don't impersonate people, brands or organisations.</li>
        <li>No fake engagement, spam, scams or misleading promotions.</li>
      </ul>
      <h2>Keep it safe</h2>
      <ul>
        <li>No sexual content involving minors — ever. We report it to the authorities.</li>
        <li>No graphic violence, nudity or content promoting self-harm or illegal activity.</li>
        <li>You must be at least 13 years old to use ATFUN.</li>
      </ul>
      <h2>Respect creators</h2>
      <ul>
        <li>Only post content you own or have permission to share.</li>
      </ul>
      <h2>Reporting and enforcement</h2>
      <p>
        Use the flag on any post, or the ••• menu on a profile, to report it. You can also block or
        mute anyone. Moderators review reports and may remove content or restrict accounts. Our
        review is done by people and is not perfect — we can't promise to catch everything, but
        every report is looked at.
      </p>
    </LegalPage>
  );
}
