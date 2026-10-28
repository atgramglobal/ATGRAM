import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Home, Search, PlusSquare, MessageCircle, LogOut } from "lucide-react";
import type { ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/lib/atgram";
import { UserAvatar } from "./UserAvatar";
import { ThemeToggle } from "./ThemeToggle";

const navCls =
  "flex flex-col items-center gap-0.5 rounded-xl p-2 text-muted-foreground transition-colors hover:text-foreground md:flex-row md:gap-3 md:px-4 md:py-3 md:text-base";
const activeCls = { className: `${navCls} text-primary md:bg-accent` };

export function AppShell({ children }: { children: ReactNode }) {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const navigate = useNavigate();

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen md:flex">
      <aside className="hidden w-64 shrink-0 flex-col gap-2 border-r-2 border-ink p-6 md:flex md:sticky md:top-0 md:h-screen">
        <Link to="/feed" className="mb-6 font-display text-3xl font-extrabold text-brand">ATGRAM</Link>
        <Link to="/feed" className={navCls} activeProps={activeCls}><Home className="h-6 w-6" /> Home</Link>
        <Link to="/explore" className={navCls} activeProps={activeCls}><Search className="h-6 w-6" /> Explore</Link>
        <Link to="/new" className={navCls} activeProps={activeCls}><PlusSquare className="h-6 w-6" /> Create</Link>
        <Link to="/inbox" className={navCls} activeProps={activeCls}><MessageCircle className="h-6 w-6" /> Messages</Link>
        {me && (
          <Link to="/u/$username" params={{ username: me.username }} className={navCls} activeProps={activeCls}>
            <UserAvatar profile={me} size={26} /> Profile
          </Link>
        )}
        <ThemeToggle className={`${navCls} mt-auto`} withLabel />
        <button onClick={signOut} className={navCls}><LogOut className="h-6 w-6" /> Sign out</button>
      </aside>

      <header className="sticky top-0 z-20 flex items-center justify-between border-b-2 border-ink bg-background/90 px-4 py-3 backdrop-blur md:hidden">
        <Link to="/feed" className="font-display text-2xl font-extrabold text-brand">ATGRAM</Link>
        <div className="flex items-center gap-1">
          <ThemeToggle className="p-2" />
          <Link to="/inbox" className="p-2" aria-label="Messages"><MessageCircle className="h-6 w-6" /></Link>
          <button onClick={signOut} className="p-2" aria-label="Sign out"><LogOut className="h-5 w-5" /></button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-xl flex-1 px-3 pb-24 pt-4 md:pb-10 md:pt-8">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-20 flex justify-around border-t-2 border-ink bg-card py-1 md:hidden">
        <Link to="/feed" className={navCls} activeProps={activeCls} aria-label="Home"><Home className="h-6 w-6" /></Link>
        <Link to="/explore" className={navCls} activeProps={activeCls} aria-label="Explore"><Search className="h-6 w-6" /></Link>
        <Link to="/new" className={navCls} activeProps={activeCls} aria-label="Create"><PlusSquare className="h-6 w-6" /></Link>
        {me && (
          <Link to="/u/$username" params={{ username: me.username }} className={navCls} aria-label="Profile">
            <UserAvatar profile={me} size={28} />
          </Link>
        )}
      </nav>
    </div>
  );
}
