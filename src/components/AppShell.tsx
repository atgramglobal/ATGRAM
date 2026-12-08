import { Link, useNavigate, getRouteApi } from "@tanstack/react-router";
import logo from "@/assets/atgram-logo.webp";
import { useQueryClient } from "@tanstack/react-query";
import { Home, Search, PlusSquare, MessageCircle, LogOut, ShieldCheck, Bot, Clapperboard } from "lucide-react";
import type { ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useIsStaff, useMe, useMyRestriction } from "@/lib/atgram";
import { UserAvatar } from "./UserAvatar";
import { ThemeToggle, useSyncedTheme } from "./ThemeToggle";
import { NotificationBell } from "./NotificationBell";
import { AccountSwitcher } from "./AccountSwitcher";
import { forgetAccount } from "@/lib/account-vault";
import { Button } from "./ui/button";

const navCls =
  "flex flex-col items-center gap-0.5 rounded-xl p-2 text-muted-foreground transition-colors hover:text-foreground md:flex-row md:gap-3 md:px-4 md:py-3 md:text-base";
const activeCls = { className: `${navCls} text-primary md:bg-accent` };
const bottomCls = "flex min-w-0 flex-col items-center justify-start gap-1 px-0.5 py-2 text-center text-[9px] font-semibold leading-3 text-skybar-foreground/80 transition-colors hover:text-skybar-foreground min-[390px]:text-[10px]";
const bottomActive = { className: `${bottomCls} text-skybar-foreground bg-skybar-active` };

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
    await forgetAccount(userId);
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen md:flex">
      <aside className="hidden w-64 shrink-0 flex-col gap-2 border-r-2 border-ink p-6 md:flex md:sticky md:top-0 md:h-screen">
        <Link to="/feed" className="mb-6 flex items-center gap-2"><img src={logo} alt="ATFUN" className="h-9 w-9 rounded-full" width={36} height={36} /><span className="font-display text-3xl font-extrabold text-brand">ATFUN</span></Link>
        <Link to="/feed" className={navCls} activeProps={activeCls}><Home className="h-6 w-6" /> Home</Link>
        <Link to="/explore" className={navCls} activeProps={activeCls}><Search className="h-6 w-6" /> Explore</Link>
        <Link to="/reels" className={navCls} activeProps={activeCls}><Clapperboard className="h-6 w-6" /> Reels</Link>
        <Link to="/new" className={navCls} activeProps={activeCls}><PlusSquare className="h-6 w-6" /> Create</Link>
        <Link to="/inbox" className={navCls} activeProps={activeCls}><MessageCircle className="h-6 w-6" /> Messages</Link>
        <Link to="/ai" className={navCls} activeProps={activeCls}><Bot className="h-6 w-6" /> ATFUN AI</Link>
        <Link to="/notifications" className={navCls} activeProps={activeCls}><NotificationBell userId={userId} /> Notifications</Link>
        {me && (
          <Link to="/u/$username" params={{ username: me.username }} className={navCls} activeProps={activeCls}>
            <UserAvatar profile={me} size={26} /> Profile
          </Link>
        )}
        {isStaff && <Link to="/admin" className={navCls} activeProps={activeCls}><ShieldCheck className="h-6 w-6" /> Admin</Link>}
        <AccountSwitcher meId={userId} username={me?.username} className={`${navCls} mt-auto`} withLabel />
        <ThemeToggle className={navCls} withLabel />
        <div className="flex gap-3 px-4 text-xs text-muted-foreground">
          <Link to="/guidelines">Guidelines</Link><Link to="/privacy">Privacy</Link>
        </div>
        <Button variant="ghost" onClick={signOut} className={`${navCls} h-auto justify-start`}><LogOut className="h-6 w-6" /> Sign out</Button>
      </aside>

      <header className="sticky top-0 z-20 flex items-center justify-between border-b-2 border-ink bg-skybar px-4 py-3 text-skybar-foreground md:hidden">
        <Link to="/feed" className="flex min-w-0 items-center gap-2"><img src={logo} alt="ATFUN" className="h-9 w-9 shrink-0 rounded-full" width={36} height={36} /><span className="font-display truncate text-lg font-extrabold text-brand min-[430px]:text-2xl">ATFUN</span></Link>
        <div className="flex shrink-0 items-center gap-1">
          {isStaff && <Link to="/admin" className="p-2" aria-label="Admin"><ShieldCheck className="h-6 w-6" /></Link>}
          <AccountSwitcher meId={userId} username={me?.username} className="p-2" />
          <ThemeToggle className="p-2" />
          <Button variant="ghost" size="icon" onClick={signOut} aria-label="Sign out"><LogOut className="h-5 w-5" /></Button>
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

      <nav aria-label="Main navigation" className="bottom-navigation fixed inset-x-0 bottom-0 z-20 grid grid-cols-8 items-stretch border-t-2 border-ink bg-skybar md:hidden">
        <Link to="/feed" className={bottomCls} activeProps={bottomActive} aria-label="Home"><Home className="h-6 w-6" /><span>Home</span></Link>
        <Link to="/explore" className={bottomCls} activeProps={bottomActive} aria-label="Explore"><Search className="h-6 w-6" /><span>Explore</span></Link>
        <Link to="/reels" className={bottomCls} activeProps={bottomActive} aria-label="Reels"><Clapperboard className="h-6 w-6" /><span>Reels</span></Link>
        <Link to="/new" className={bottomCls} activeProps={bottomActive} aria-label="Create"><PlusSquare className="h-6 w-6" /><span>Create</span></Link>
        <Link to="/inbox" className={bottomCls} activeProps={bottomActive} aria-label="Messages"><MessageCircle className="h-6 w-6" /><span>Messages</span></Link>
        <Link to="/ai" className={bottomCls} activeProps={bottomActive} aria-label="ATFUN AI"><Bot className="h-6 w-6" /><span>ATFUN AI</span></Link>
        <Link to="/notifications" className={bottomCls} activeProps={bottomActive} aria-label="Notifications"><NotificationBell userId={userId} /><span>Notifications</span></Link>
        {me && (
          <Link to="/u/$username" params={{ username: me.username }} className={bottomCls} activeProps={bottomActive} aria-label="Profile">
            <UserAvatar profile={me} size={24} /><span>Profile</span>
          </Link>
        )}
      </nav>
    </div>
  );
}
