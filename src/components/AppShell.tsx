import { Link, useNavigate, getRouteApi } from "@tanstack/react-router";
import logo from "@/assets/atgram-logo.webp";
import { useQueryClient } from "@tanstack/react-query";
import { Home, Search, PlusSquare, MessageCircle, LogOut, ShieldCheck, Bot } from "lucide-react";
import type { ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useIsStaff, useMe, useMyRestriction } from "@/lib/atgram";
import { UserAvatar } from "./UserAvatar";
import { ThemeToggle, useSyncedTheme } from "./ThemeToggle";

const navCls =
  "flex flex-col items-center gap-0.5 rounded-xl p-2 text-muted-foreground transition-colors hover:text-foreground md:flex-row md:gap-3 md:px-4 md:py-3 md:text-base";
const activeCls = { className: `${navCls} text-primary md:bg-accent` };

export function AppShell({ children }: { children: ReactNode }) {
  const { userId } = getRouteApi("/_authenticated").useRouteContext();
  const { data: me } = useMe();
  useSyncedTheme(me?.theme_preference);
  const { data: isStaff } = useIsStaff(userId);
  const { data: restriction } = useMyRestriction(userId);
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
        <Link to="/feed" className="mb-6 flex items-center gap-2"><img src={logo} alt="ATGRAM" className="h-9 w-9 rounded-full" width={36} height={36} /><span className="font-display text-3xl font-extrabold text-brand">ATGRAM</span></Link>
        <Link to="/feed" className={navCls} activeProps={activeCls}><Home className="h-6 w-6" /> Home</Link>
        <Link to="/explore" className={navCls} activeProps={activeCls}><Search className="h-6 w-6" /> Explore</Link>
        <Link to="/new" className={navCls} activeProps={activeCls}><PlusSquare className="h-6 w-6" /> Create</Link>
        <Link to="/inbox" className={navCls} activeProps={activeCls}><MessageCircle className="h-6 w-6" /> Messages</Link>
        <Link to="/ai" className={navCls} activeProps={activeCls}><Bot className="h-6 w-6" /> ATGRAM AI</Link>
        {me && (
          <Link to="/u/$username" params={{ username: me.username }} className={navCls} activeProps={activeCls}>
            <UserAvatar profile={me} size={26} /> Profile
          </Link>
        )}
        {isStaff && <Link to="/admin" className={navCls} activeProps={activeCls}><ShieldCheck className="h-6 w-6" /> Admin</Link>}
        <ThemeToggle className={`${navCls} mt-auto`} withLabel />
        <div className="flex gap-3 px-4 text-xs text-muted-foreground">
          <Link to="/guidelines">Guidelines</Link><Link to="/privacy">Privacy</Link>
        </div>
        <button onClick={signOut} className={navCls}><LogOut className="h-6 w-6" /> Sign out</button>
      </aside>

      <header className="sticky top-0 z-20 flex items-center justify-between border-b-2 border-ink bg-background/90 px-4 py-3 backdrop-blur md:hidden">
        <Link to="/feed" className="flex items-center gap-2"><img src={logo} alt="ATGRAM" className="h-9 w-9 rounded-full" width={36} height={36} /><span className="font-display text-2xl font-extrabold text-brand">ATGRAM</span></Link>
        <div className="flex items-center gap-1">
          {isStaff && <Link to="/admin" className="p-2" aria-label="Admin"><ShieldCheck className="h-6 w-6" /></Link>}
          <ThemeToggle className="p-2" />
          <Link to="/inbox" className="p-2" aria-label="Messages"><MessageCircle className="h-6 w-6" /></Link>
          <button onClick={signOut} className="p-2" aria-label="Sign out"><LogOut className="h-5 w-5" /></button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-xl flex-1 px-3 pb-24 pt-4 md:pb-10 md:pt-8">
        {restriction && (
          <div role="alert" className="mb-4 rounded-2xl border-2 border-destructive bg-card p-4 text-sm">
            <p className="font-bold text-destructive">Your account is restricted</p>
            <p className="mt-1">Reason: {restriction.reason}. {restriction.until ? `Until ${new Date(restriction.until).toLocaleDateString()}.` : "Until further notice."} You can still browse, but can't post, comment, follow or message.</p>
          </div>
        )}
        {children}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-20 flex justify-around border-t-2 border-ink bg-card py-1 md:hidden">
        <Link to="/feed" className={navCls} activeProps={activeCls} aria-label="Home"><Home className="h-6 w-6" /></Link>
        <Link to="/explore" className={navCls} activeProps={activeCls} aria-label="Explore"><Search className="h-6 w-6" /></Link>
        <Link to="/new" className={navCls} activeProps={activeCls} aria-label="Create"><PlusSquare className="h-6 w-6" /></Link>
        <Link to="/ai" className={navCls} activeProps={activeCls} aria-label="ATGRAM AI"><Bot className="h-6 w-6" /></Link>
        {me && (
          <Link to="/u/$username" params={{ username: me.username }} className={navCls} aria-label="Profile">
            <UserAvatar profile={me} size={28} />
          </Link>
        )}
      </nav>
    </div>
  );
}
