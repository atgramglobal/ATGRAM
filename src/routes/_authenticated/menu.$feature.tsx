import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/menu/$feature")({
  component: MenuFeature,
});

const features: Record<
  string,
  { title: string; description: string; destination?: "/communities" | "/admin"; action?: string }
> = {
  advertise: {
    title: "ATFUN ADVERTISEMENTS",
    description: "Advertising campaigns, promotions and sponsored content tools.",
  },
  education: {
    title: "ATFUN EDUCATION",
    description: "Learning resources, education services and study tools.",
  },
  office: { title: "ATFUN OFFICE", description: "Productivity tools and document workspaces." },
  shopping: {
    title: "ATFUN SHOPPING",
    description: "Shopping, products, sellers and marketplace services.",
  },
  bible: { title: "BIBLE", description: "Bible reading and scripture study." },
  communities: {
    title: "COMMUNITIES & EVENTS",
    description: "Discover and take part in ATFUN communities and events.",
    destination: "/communities",
    action: "Open Communities",
  },
  constitution: {
    title: "CONSTITUTION",
    description: "Read the ATFUN constitution and platform governance information.",
  },
  support: {
    title: "CUSTOMER SUPPORT & HELP CENTER",
    description: "Help, support guidance and customer service requests.",
  },
  dictionary: { title: "DICTIONARY", description: "Look up words, definitions and meanings." },
  founder: {
    title: "FOUNDER COMMAND CENTER",
    description: "Restricted founder administration and platform operations.",
    destination: "/admin",
    action: "Open Founder Command Center",
  },
  language: {
    title: "LANGUAGE & TRANSLATION",
    description: "Language tools and translation services.",
  },
  radio: { title: "LIVE RADIO", description: "Live radio stations and audio broadcasts." },
  tv: { title: "LIVE TV", description: "Television channels and live broadcasts." },
  music: { title: "MUSIC", description: "Music discovery and listening tools." },
  news: { title: "NEWS UPDATES", description: "News headlines and updates." },
  quran: { title: "QUARAN", description: "Quran reading and study resources." },
  verified: {
    title: "VERIFIED BADGE",
    description: "Information about profile and account verification.",
  },
  "world-data": {
    title: "WORLD DATA & STATISTICS",
    description: "World information, population and economic statistics.",
  },
  offline: {
    title: "ATFUN Offline Center",
    description:
      "Understand which ATFUN features need an internet connection and how to prepare for offline use.",
  },
};

function MenuFeature() {
  const { feature } = Route.useParams();
  const item = features[feature];

  if (!item) {
    return (
      <section className="mx-auto w-full max-w-xl space-y-4 p-4">
        <h1 className="text-2xl font-extrabold">Menu feature not found</h1>
        <Link to="/feed" className="font-bold text-primary underline">
          Return to ATFUN
        </Link>
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-xl space-y-4 p-4">
      <Link
        to="/feed"
        className="inline-flex min-h-10 items-center font-semibold text-primary underline"
      >
        ← Back to ATFUN
      </Link>
      <div className="rounded-2xl border-2 border-ink bg-card p-5">
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          ATFUN menu
        </p>
        <h1 className="mt-2 text-2xl font-extrabold">{item.title}</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">{item.description}</p>
        <div className="mt-5 rounded-xl border border-border bg-muted/40 p-4">
          <p className="font-semibold">Feature workspace</p>
          <p className="mt-1 text-sm text-muted-foreground">
            This original menu section is now included in the native app. Its dedicated tools and
            screens are being ported from your prototype in the next implementation passes.
          </p>
        </div>
        {item.destination && item.action && (
          <Link
            to={item.destination}
            className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-4 py-2 font-bold text-primary-foreground"
          >
            {item.action}
          </Link>
        )}
      </div>
    </section>
  );
}
