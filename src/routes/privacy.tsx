import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/LegalPage";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy policy — ATFUN" },
      {
        name: "description",
        content: "What information ATFUN collects, why, and the choices you have.",
      },
      { property: "og:title", content: "ATFUN privacy policy" },
      {
        property: "og:description",
        content: "What information ATFUN collects, why, and the choices you have.",
      },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Privacy,
});

function Privacy() {
  return (
    <LegalPage title="Privacy policy" updated="October 2026">
      <p>
        This policy explains what ATFUN collects and why. It is written with the Kenya Data
        Protection Act, 2019 and similar laws in mind.
      </p>
      <h2>What we collect</h2>
      <ul>
        <li>
          <b>Account details:</b> email address, username, and an optional name, bio and profile
          photo.
        </li>
        <li>
          <b>Content you create:</b> posts, captions, comments, likes, follows and direct messages.
        </li>
        <li>
          <b>Safety records:</b> reports you send, blocks, mutes, and any moderation actions on your
          account.
        </li>
      </ul>
      <p>
        We don't collect your location, contacts or device sensors unless a feature needs them, and
        we'll ask first.
      </p>
      <h2>Why we use it</h2>
      <ul>
        <li>To run the service: showing your profile, feed and messages.</li>
        <li>To keep people safe: reviewing reports and stopping abuse.</li>
        <li>We do not sell your personal data.</li>
      </ul>
      <h2>Who can see it</h2>
      <ul>
        <li>
          Your profile is visible to signed-in ATFUN members. Private-account posts are visible to
          you and approved followers; authorized moderators retain access for safety reviews.
          Blocking prevents the blocked account from viewing your posts.
        </li>
        <li>
          Direct messages are visible only to the sender and recipient. They are protected by access
          controls but are <b>not</b> end-to-end encrypted.
        </li>
        <li>Moderators can see reported content and reports.</li>
      </ul>
      <h2>Your rights</h2>
      <p>
        You can view and edit your profile, delete your posts and comments, and block or mute
        others. You can ask us to access, correct or delete your data. Account deletion and data
        export tools are coming to settings.
      </p>
      <h2>Changes</h2>
      <p>We'll update this page when our practices change.</p>
      <p className="text-sm text-muted-foreground">
        This policy is a starting template and should be reviewed by a qualified legal adviser
        before launch.
      </p>
    </LegalPage>
  );
}
