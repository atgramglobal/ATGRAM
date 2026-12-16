import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import logo from "@/assets/atfun-logo.svg";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import hero from "@/assets/hero.webp";

export const Route = createFileRoute("/")({
  head: () => ({
    links: [{ rel: "preload", as: "image", href: hero, fetchPriority: "high" }],
    meta: [
      { title: "ATFUN — Connect. Create. Discover." },
      {
        name: "description",
        content: "Post photos, follow friends, like, comment and chat on ATFUN.",
      },
      { property: "og:title", content: "ATFUN — Connect. Create. Discover." },
      {
        property: "og:description",
        content: "Post photos, follow friends, like, comment and chat on ATFUN.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const navigate = useNavigate();
  const [checkingSession, setCheckingSession] = useState(true);
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    let active = true;
    const openApp = async () => {
      // Keep the branded opening screen visible for at least four seconds,
      // while checking the session in parallel.
      const minimumSplashTime = new Promise<void>((resolve) => {
        window.setTimeout(resolve, 4000);
      });
      let hasSession = false;
      try {
        const { data } = await supabase.auth.getSession();
        hasSession = Boolean(data.session);
      } catch {
        hasSession = false;
      }
      await minimumSplashTime;
      if (!active) return;
      setSignedIn(hasSession);
      try {
        await navigate({ to: hasSession ? "/feed" : "/auth", replace: true });
      } finally {
        if (active) setCheckingSession(false);
      }
    };
    void openApp();
    return () => {
      active = false;
    };
  }, [navigate]);

  if (checkingSession) {
    return (
      <main
        className="flex min-h-[100dvh] flex-col items-center justify-center gap-5 bg-[#073bff] px-6 text-center text-white"
        aria-label="Opening ATFUN"
        role="status"
      >
        <div className="flex flex-col items-center">
          <img
            src={logo}
            alt="ATFUN logo"
            className="h-36 w-36 object-contain"
            width={144}
            height={144}
            fetchPriority="high"
          />
          <p className="mt-2 text-3xl font-black lowercase tracking-tight">atfun</p>
          <div className="mt-5 flex items-center justify-center gap-2" aria-label="Loading">
            <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-white [animation-delay:0ms]" />
            <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-white [animation-delay:160ms]" />
            <span className="h-2.5 w-2.5 animate-bounce rounded-full bg-white [animation-delay:320ms]" />
          </div>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen overflow-hidden bg-welcome">
      <header className="flex items-center justify-between px-5 py-5 md:px-12">
        <span className="flex items-center gap-2">
          <img
            src={logo}
            alt="ATFUN"
            className="atfun-logo-badge h-12 w-12 shrink-0 rounded-full object-contain"
            width={150}
            height={84}
          />
        </span>
        <Button asChild variant="popOutline" size="sm">
          <Link to={signedIn ? "/feed" : "/auth"}>{signedIn ? "Open app" : "Log in"}</Link>
        </Button>
      </header>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-6 md:grid-cols-2 md:px-12 md:pt-12">
        <div>
          <span className="inline-block rounded-full border-2 border-ink bg-sun px-4 py-1 text-sm font-bold">
            Connect. Create. Discover.
          </span>
          <h1 className="mt-6 text-5xl font-extrabold leading-[0.95] md:text-7xl">
            Your people. <span className="text-brand">Your stage.</span>
          </h1>
          <p className="mt-5 max-w-md text-lg text-muted-foreground">
            Post your photos, follow your people, drop likes and comments, and slide into DMs — all
            on ATFUN.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild variant="pop" size="lg" className="h-12 px-8 text-base">
              <Link to={signedIn ? "/feed" : "/auth"}>
                {signedIn ? "Go to my feed" : "Sign up"}
              </Link>
            </Button>
            {!signedIn && (
              <Button asChild variant="popOutline" size="lg" className="h-12 px-8 text-base">
                <Link to="/auth">Log in</Link>
              </Button>
            )}
          </div>
        </div>
        <div className="relative">
          <div className="absolute -inset-3 rotate-3 rounded-[2rem] bg-brand opacity-70 blur-sm" />
          <img
            src={hero}
            fetchPriority="high"
            decoding="async"
            alt="Friends taking colorful selfies"
            width={1024}
            height={1280}
            className="relative aspect-[4/5] w-full rounded-[2rem] border-2 border-ink object-cover shadow-pop-lg"
          />
        </div>
      </section>
      <footer className="flex justify-center gap-6 pb-8 text-sm text-muted-foreground">
        <Link to="/guidelines">Community guidelines</Link>
        <Link to="/privacy">Privacy policy</Link>
      </footer>
    </div>
  );
}
