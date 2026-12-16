import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Activity,
  BarChart3,
  CircleHelp,
  Command,
  Gauge,
  ShieldCheck,
} from "lucide-react";
import { useMe } from "@/lib/atfun";

export const Route = createFileRoute("/_authenticated/founder-command-center")({
  component: FounderCommandCenter,
});

const sections = [
  {
    title: "Platform overview",
    detail: "A central place for ATFUN platform operations.",
    icon: BarChart3,
  },
  {
    title: "System health",
    detail: "Review service status and operational checks as they are connected.",
    icon: Activity,
  },
  { title: "Performance", detail: "Monitor platform performance and usage insights.", icon: Gauge },
  {
    title: "Founder tools",
    detail: "A workspace for founder-only tools and configuration.",
    icon: Command,
  },
];

function FounderCommandCenter() {
  const { data: me, isLoading } = useMe();
  const isFounderAccount = me?.username?.toLowerCase() === "atfun";

  if (isLoading) return <div className="min-h-[60vh] animate-pulse bg-background" />;
  if (!isFounderAccount)
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-6 text-center">
        <div>
          <ShieldCheck className="mx-auto mb-3 h-10 w-10 text-blue-600" />
          <h1 className="text-xl font-black">Founder access only</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Switch to the @atfun account to open this workspace.
          </p>
        </div>
      </div>
    );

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
      <section className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 pb-8">
        <div className="mx-auto w-full max-w-3xl space-y-5">
          <div className="rounded-xl bg-blue-700 p-5 text-white">
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-9 w-9 shrink-0" />
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-blue-100">
                  Founder workspace
                </p>
                <h2 className="text-2xl font-black">Welcome, @atfun</h2>
              </div>
            </div>
            <p className="mt-3 text-sm font-medium text-blue-50">
              Your central workspace for managing and understanding the ATFUN platform.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {sections.map(({ title, detail, icon: Icon }) => (
              <article key={title} className="border border-border bg-card p-4">
                <Icon className="mb-3 h-7 w-7 text-blue-600" />
                <h3 className="font-black">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{detail}</p>
              </article>
            ))}
          </div>
          <div className="border border-border bg-card p-4">
            <div className="flex items-center gap-2">
              <CircleHelp className="h-5 w-5 text-blue-600" />
              <h3 className="font-black">Workspace status</h3>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              The Founder Command Center shell is ready. Live platform metrics and administrative
              actions will appear when their independent service connections are implemented.
            </p>
          </div>
        </div>
      </section>
      <footer
        aria-label="Blank bottom navigation bar"
        className="h-[calc(56px+env(safe-area-inset-bottom))] shrink-0 bg-blue-700 pb-[env(safe-area-inset-bottom)]"
      />
    </main>
  );
}
