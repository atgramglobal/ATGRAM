import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-welcome">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 py-5">
        <Link to="/" className="font-display text-2xl font-extrabold text-brand">ATGRAM</Link>
        <nav className="flex gap-4 text-sm text-muted-foreground">
          <Link to="/guidelines" activeProps={{ className: "text-primary font-semibold" }}>Guidelines</Link>
          <Link to="/privacy" activeProps={{ className: "text-primary font-semibold" }}>Privacy</Link>
        </nav>
      </header>
      <article className="mx-auto max-w-3xl space-y-4 px-5 pb-16 leading-relaxed [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-extrabold [&_li]:ml-5 [&_li]:list-disc">
        <h1 className="text-4xl font-extrabold">{title}</h1>
        <p className="text-sm text-muted-foreground">Last updated {updated}</p>
        {children}
      </article>
    </div>
  );
}
