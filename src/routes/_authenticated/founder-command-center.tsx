import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Bot, CalendarDays, ImagePlus, Globe2, ShieldCheck } from "lucide-react";
import { useMe } from "@/lib/atfun";

export const Route = createFileRoute("/_authenticated/founder-command-center")({
  component: FounderCommandCenter,
});

function FounderCommandCenter() {
  const { data: me, isLoading } = useMe();
  const founderUsernames = ["ezrashamwama", "atgram"];
  const isFounderAccount = founderUsernames.includes(me?.username?.toLowerCase() ?? "");

  if (isLoading) return <div className="min-h-[60vh] bg-background" />;
  if (!isFounderAccount) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-6 text-center">
        <p className="text-base font-bold">
          Switch to either the @ezrashamwama or @atgram account to open this workspace.
        </p>
      </div>
    );
  }

  return (
    <main className="fixed inset-0 z-[1200] flex h-[100dvh] flex-col overflow-hidden bg-background text-foreground">
      <header className="z-10 flex h-[calc(56px+env(safe-area-inset-top))] shrink-0 items-end bg-blue-700 px-3 pb-3 pt-[env(safe-area-inset-top)] text-white shadow-md">
        <div className="relative flex h-10 w-full items-center justify-center">
          <Link
            to="/feed"
            aria-label="Back"
            className="absolute left-0 flex h-10 w-10 items-center justify-center rounded-md hover:bg-white/15"
          >
            <ArrowLeft className="h-6 w-6" strokeWidth={3} />
          </Link>
          <h1 className="text-center text-base font-black tracking-wide">FOUNDER COMMAND CENTER</h1>
        </div>
      </header>

      <section
        aria-label="Founder Command Center workspace"
        className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain bg-background p-4"
      >
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-blue-600" />
            <h2 className="text-lg font-black">FOUNDER WORKSPACE</h2>
          </div>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Central control space for managing ATFUN improvements and the opening-screen experience.
          </p>
        </div>

        <article className="space-y-2 rounded-2xl border-2 border-blue-600 bg-card p-4">
          <div className="flex items-center gap-2">
            <Bot className="h-6 w-6 text-blue-600" />
            <h2 className="font-black">APP COMMAND</h2>
          </div>
          <p className="text-sm leading-6">
            Describe or dictate an app change in ordinary language. The planned workflow analyses
            ATFUN's source code, makes the change, runs checks, prepares a preview for your
            approval, then publishes the approved update for everyone using ATFUN.
          </p>
          <p className="text-xs font-bold text-amber-700 dark:text-amber-400">
            Automation service and secure deployment connection still need to be built before
            commands can execute.
          </p>
        </article>

        <article className="space-y-2 rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-6 w-6 text-blue-600" />
            <h2 className="font-black">AUTOMATIC OCCASION THEMES</h2>
          </div>
          <p className="text-sm leading-6">
            Automatically change the opening-screen background for national and international
            occasions, display the theme for its scheduled period, and restore the normal background
            when the occasion ends. National themes should follow each user's selected country.
          </p>
        </article>

        <article className="space-y-2 rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center gap-2">
            <ImagePlus className="h-6 w-6 text-blue-600" />
            <h2 className="font-black">CUSTOM OPENING-SCREEN BACKGROUND</h2>
          </div>
          <p className="text-sm leading-6">
            Upload an image or describe a picture for AI creation. Preview and crop it, choose when
            it should appear, and publish it for everyone. A manually selected background takes
            priority over an occasion theme; scheduled expiry restores the automatic theme or normal
            background.
          </p>
        </article>

        <article className="space-y-2 rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center gap-2">
            <Globe2 className="h-6 w-6 text-blue-600" />
            <h2 className="font-black">APP-WIDE RELEASES</h2>
          </div>
          <p className="text-sm leading-6">
            Approved app changes should roll out automatically to all ATFUN users, without requiring
            a manual app update where the installed web app supports it.
          </p>
        </article>
      </section>

      <footer
        aria-label="Blank bottom navigation bar"
        className="h-[calc(56px+env(safe-area-inset-bottom))] shrink-0 bg-blue-700 pb-[env(safe-area-inset-bottom)]"
      />
    </main>
  );
}
