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
import logo from "@/assets/atfun-logo.webp";

import appCss from "../styles.css?url";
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
    const splashTimer = window.setTimeout(() => setShowStartupSplash(false), 2400);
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
          <div className="atfun-startup-emojis" aria-hidden="true">
            {(
              [
                ["🚀", 3, 2.5, 0],
                ["😂", 8, 3.1, 0.4],
                ["❤️", 14, 2.7, 0.8],
                ["🎉", 20, 3.4, 0.2],
                ["🔥", 26, 2.6, 1.1],
                ["🌟", 32, 3.2, 0.6],
                ["😍", 38, 2.8, 1.4],
                ["🎵", 44, 3.5, 0.3],
                ["⚽", 50, 2.5, 1.0],
                ["💬", 56, 3.0, 0.5],
                ["📸", 62, 2.7, 1.3],
                ["🌈", 68, 3.3, 0.1],
                ["💯", 74, 2.6, 0.9],
                ["🥳", 80, 3.4, 0.7],
                ["✨", 86, 2.8, 1.5],
                ["🎮", 92, 3.1, 0.2],
                ["💙", 97, 2.5, 1.2],
                ["👑", 5, 3.3, 1.6],
                ["🌍", 17, 2.7, 1.8],
                ["🕺", 29, 3.0, 1.1],
                ["💃", 41, 2.6, 1.9],
                ["🎯", 53, 3.4, 1.4],
                ["🤩", 65, 2.5, 1.7],
                ["🎤", 77, 3.2, 1.0],
                ["🏆", 89, 2.8, 1.9],
                ["😎", 11, 3.5, 2.0],
                ["💫", 35, 2.6, 2.1],
                ["🎊", 59, 3.1, 1.8],
                ["🌺", 83, 2.7, 2.2],
                ["🤗", 23, 3.3, 2.0],
                ["📱", 71, 2.5, 2.1],
                ["🌠", 95, 3.4, 2.2],
              ] as const
            ).map(([emoji, left, duration, delay], index) => (
              <span
                key={`${emoji}-${index}`}
                className={`atfun-startup-emoji ${index % 2 === 0 ? "atfun-startup-emoji-up" : "atfun-startup-emoji-down"}`}
                style={{
                  left: `${left}%`,
                  animationDuration: `${duration}s`,
                  animationDelay: `${delay}s`,
                }}
              >
                {emoji}
              </span>
            ))}
          </div>
          <div className="atfun-startup-stage">
            <div className="atfun-startup-glass" aria-hidden="true" />
            <img src={logo} alt="ATFUN" className="atfun-startup-logo atfun-logo-badge" />
            <img
              src={logo}
              alt=""
              aria-hidden="true"
              className="atfun-startup-reflection atfun-logo-badge"
            />
          </div>
        </div>
      )}
    </QueryClientProvider>
  );
}
