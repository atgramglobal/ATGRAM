import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import hero from "@/assets/hero.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ATGRAM — Share your moments, loud" },
      { name: "description", content: "Post photos, follow friends, like, comment and chat on ATGRAM." },
      { property: "og:title", content: "ATGRAM — Share your moments, loud" },
      { property: "og:description", content: "Post photos, follow friends, like, comment and chat on ATGRAM." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
  }, []);

  return (
    <div className="min-h-screen overflow-hidden">
      <header className="flex items-center justify-between px-5 py-5 md:px-12">
        <span className="font-display text-3xl font-extrabold text-brand">ATGRAM</span>
        <Button asChild variant="popOutline" size="sm">
          <Link to={signedIn ? "/feed" : "/auth"}>{signedIn ? "Open app" : "Log in"}</Link>
        </Button>
      </header>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-6 md:grid-cols-2 md:px-12 md:pt-12">
        <div>
          <span className="inline-block -rotate-2 rounded-full border-2 border-ink bg-sun px-4 py-1 text-sm font-bold">
            📸 Your world, in full color
          </span>
          <h1 className="mt-6 text-5xl font-extrabold leading-[0.95] md:text-7xl">
            Share it <span className="text-brand">loud.</span>
          </h1>
          <p className="mt-5 max-w-md text-lg text-muted-foreground">
            Post your photos, follow your people, drop likes and comments, and slide into DMs — all on ATGRAM.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild variant="pop" size="lg" className="h-12 px-8 text-base">
              <Link to={signedIn ? "/feed" : "/auth"}>{signedIn ? "Go to my feed" : "Join ATGRAM"}</Link>
            </Button>
          </div>
        </div>
        <div className="relative">
          <div className="absolute -inset-3 rotate-3 rounded-[2rem] bg-brand" />
          <img
            src={hero}
            alt="Friends taking colorful selfies"
            width={1024}
            height={1280}
            className="relative aspect-[4/5] w-full rounded-[2rem] border-2 border-ink object-cover shadow-pop-lg"
          />
        </div>
      </section>
    </div>
  );
}
