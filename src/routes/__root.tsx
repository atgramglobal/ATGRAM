import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";

import appCss from "../styles.css?url";
import startupArtwork from "@/assets/atfun-logo.webp";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { supabase } from "@/integrations/supabase/client";
import { Toaster } from "@/components/ui/sonner";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-brand">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "ATFUN — Share your moments" },
      {
        name: "description",
        content: "ATFUN is a social network to connect, create and discover.",
      },
      { property: "og:title", content: "ATFUN — Share your moments" },
      {
        property: "og:description",
        content: "ATFUN is a social network to connect, create and discover.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/atfun-favicon.svg", type: "image/svg+xml" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Syne:wght@600;700;800&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("atfun-theme")||localStorage.getItem(String.fromCharCode(97,116,103,114,97,109,45,116,104,101,109,101))||"dark";localStorage.setItem("atfun-theme",t);localStorage.removeItem(String.fromCharCode(97,116,103,114,97,109,45,116,104,101,109,101));var d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d)}catch(e){document.documentElement.classList.add("dark")}})()`;

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
  const [showStartupSplash, setShowStartupSplash] = useState(true);

  useEffect(() => {
    const splashTimer = window.setTimeout(() => setShowStartupSplash(false), 4000);
    return () => window.clearTimeout(splashTimer);
  }, []);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      // Auth callbacks must not await further auth requests while its lock is held.
      queueMicrotask(() => {
        queryClient.setQueryData(["auth-user"], session?.user ?? null);
        if (event === "SIGNED_OUT") queryClient.clear();
        else
          queryClient.invalidateQueries({
            predicate: (query) => query.queryKey[0] !== "auth-user",
          });
        router.invalidate();
      });
    });
    return () => data.subscription.unsubscribe();
  }, [router, queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <Outlet />
      <Toaster />
      {showStartupSplash && (
        <div className="atfun-startup-splash" role="status" aria-label="ATFUN is starting">
          <div className="atfun-startup-emoji-cloud" aria-hidden="true">
            {[
              "😂",
              "😍",
              "🥳",
              "😎",
              "❤️",
              "🔥",
              "🌟",
              "🎉",
              "🤣",
              "😘",
              "💖",
              "✨",
              "🤩",
              "🌈",
              "💯",
              "👏",
              "🥰",
              "🚀",
              "🎶",
              "🌍",
              "😇",
              "💫",
              "🦋",
              "💥",
              "🌸",
              "🙌",
              "😁",
              "💙",
              "⭐",
              "🎊",
              "😜",
              "💚",
              "🤗",
              "🌺",
              "⚡",
              "🎈",
            ]
              .flatMap((emoji, index) =>
                [0, 1, 2].map((copy) => ({ emoji, index: copy * 36 + index })),
              )
              .map(({ emoji, index }) => (
                <span
                  key={index}
                  className={`atfun-startup-emoji-cloud-item ${index % 2 === 0 ? "atfun-emoji-up" : "atfun-emoji-down"}`}
                  style={{
                    left: `${2 + ((index * 37) % 96)}%`,
                    animationDelay: `${-((index * 7) % 19) / 10}s`,
                    animationDuration: `${0.85 + (index % 7) * 0.13}s`,
                  }}
                >
                  {emoji}
                </span>
              ))}
          </div>
          <img className="atfun-startup-image" src={startupArtwork} alt="ATFUN" draggable={false} />
        </div>
      )}
    </QueryClientProvider>
  );
}
