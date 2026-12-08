import { Link, useNavigate, getRouteApi } from "@tanstack/react-router";
import logo from "@/assets/atgram-logo.webp";
import { useQueryClient } from "@tanstack/react-query";
import { Home, Search, PlusSquare, MessageCircle, LogOut, ShieldCheck, Bot, Clapperboard, Menu, Settings, X } from "lucide-react";
import { useState } from "react";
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

      <header className="sticky top-0 z-30 flex min-h-[76px] items-center justify-between border-b-2 border-[#22C55E] bg-[#061936] px-3 py-2 text-white md:hidden">
        <div className="flex min-w-0 items-center gap-3">
          <button type="button" onClick={() => setMobileMenuOpen((open) => !open)} className="flex shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg px-1.5 py-1 text-[#22C55E]" aria-label={mobileMenuOpen ? "Close menu" : "Open menu"} aria-expanded={mobileMenuOpen}>
            {mobileMenuOpen ? <X className="h-7 w-7" /> : <Menu className="h-7 w-7" />}
            <span className="text-[10px] font-extrabold tracking-wider text-white">MENU</span>
          </button>
          <Link to="/feed" className="flex min-w-0 items-center gap-2">
            <img src={logo} alt="ATFUN" className="h-12 w-12 shrink-0 rounded-full object-cover" width={48} height={48} />
            <span className="font-display truncate text-2xl font-black tracking-tight text-white min-[430px]:text-3xl">ATFUN</span>
          </Link>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link to="/explore" className="rounded-lg p-2 text-white" aria-label="Search"><Search className="h-8 w-8" /></Link>
          <Link to="/settings" className="rounded-lg p-2 text-white" aria-label="Settings"><Settings className="h-8 w-8" /></Link>
          <Button variant="ghost" size="icon" onClick={signOut} className="h-10 w-10 text-white hover:bg-white/10" aria-label="Sign out"><LogOut className="h-7 w-7" /></Button>
        </div>
        {mobileMenuOpen && (
          <div className="absolute left-0 right-0 top-full z-40 border-b-2 border-[#22C55E] bg-[#061936] p-3 shadow-xl">
            <div className="grid grid-cols-2 gap-2">
              <Link onClick={() => setMobileMenuOpen(false)} to="/feed" className="rounded-xl p-3 font-semibold text-white hover:bg-white/10"><Home className="mr-2 inline h-5 w-5" />Home</Link>
              <Link onClick={() => setMobileMenuOpen(false)} to="/reels" className="rounded-xl p-3 font-semibold text-white hover:bg-white/10"><Clapperboard className="mr-2 inline h-5 w-5" />Reels</Link>
              <Link onClick={() => setMobileMenuOpen(false)} to="/explore" className="rounded-xl p-3 font-semibold text-white hover:bg-white/10"><Search className="mr-2 inline h-5 w-5" />Explore</Link>
              <Link onClick={() => setMobileMenuOpen(false)} to="/settings" className="rounded-xl p-3 font-semibold text-white hover:bg-white/10"><Settings className="mr-2 inline h-5 w-5" />Settings</Link>
              {isStaff && <Link onClick={() => setMobileMenuOpen(false)} to="/admin" className="rounded-xl p-3 font-semibold text-white hover:bg-white/10"><ShieldCheck className="mr-2 inline h-5 w-5" />Admin</Link>}
              {me && <Link onClick={() => setMobileMenuOpen(false)} to="/u/$username" params={{ username: me.username }} className="rounded-xl p-3 font-semibold text-white hover:bg-white/10"><UserAvatar profile={me} size={22} /> <span className="ml-2">Profile</span></Link>}
              <div className="flex items-center gap-2 rounded-xl p-3 text-white"><AccountSwitcher meId={userId} username={me?.username} /><span className="text-sm">Switch account</span></div>
              <div className="rounded-xl p-3 text-white"><ThemeToggle withLabel /></div>
            </div>
          </div>
        )}
      </header>      <nav aria-label="Main navigation" className="bottom-navigation fixed inset-x-0 bottom-0 z-30 grid grid-cols-7 items-stretch border-t-2 border-[#22C55E] bg-[#061936] pb-[env(safe-area-inset-bottom)] md:hidden">
        <Link to="/feed" className={bottomCls} activeProps={bottomActive} aria-label="Home"><Home className="h-7 w-7" /><span>Home</span></Link>
        <Link to="/reels" className={bottomCls} activeProps={bottomActive} aria-label="Reels"><Clapperboard className="h-7 w-7" /><span>Reels</span></Link>
        <Link to="/new" className={bottomCls} activeProps={bottomActive} aria-label="Create"><PlusSquare className="h-7 w-7" /><span>Create</span></Link>
        <Link to="/inbox" className={bottomCls} activeProps={bottomActive} aria-label="Messages"><MessageCircle className="h-7 w-7" /><span>Messages</span></Link>
        <Link to="/ai" className={bottomCls} activeProps={bottomActive} aria-label="ATFUN AI"><Bot className="h-7 w-7" /><span>ATFUN AI</span></Link>
        <Link to="/notifications" className={bottomCls} activeProps={bottomActive} aria-label="Notifications"><NotificationBell userId={userId} /><span>Notifications</span></Link>
        {me && <Link to="/u/$username" params={{ username: me.username }} className={bottomCls} activeProps={bottomActive} aria-label="Profile"><UserAvatar profile={me} size={27} /><span>Profile</span></Link>}
      </nav>, useNavigate, getRouteApi } from "@tanstack/react-router";
import logo from "@/assets/atgram-logo.webp";
import { useQueryClient } from "@tanstack/react-query";
import { Home, Search, PlusSquare, MessageCircle, LogOut, ShieldCheck, Bot, Clapperboard, Menu, Settings, X } from "lucide-react";
import { useState } from "react";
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

      <header className="sticky top-0 z-30 flex min-h-[76px] items-center justify-between border-b-2 border-[#22C55E] bg-[#061936] px-3 py-2 text-white md:hidden">
        <div className="flex min-w-0 items-center gap-3">
          <button type="button" onClick={() => setMobileMenuOpen((open) => !open)} className="flex shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg px-1.5 py-1 text-[#22C55E]" aria-label={mobileMenuOpen ? "Close menu" : "Open menu"} aria-expanded={mobileMenuOpen}>
            {mobileMenuOpen ? <X className="h-7 w-7" /> : <Menu className="h-7 w-7" />}
            <span className="text-[10px] font-extrabold tracking-wider text-white">MENU</span>
          </button>
          <Link to="/feed" className="flex min-w-0 items-center gap-2">
            <img src={logo} alt="ATFUN" className="h-12 w-12 shrink-0 rounded-full object-cover" width={48} height={48} />
            <span className="font-display truncate text-2xl font-black tracking-tight text-white min-[430px]:text-3xl">ATFUN</span>
          </Link>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link to="/explore" className="rounded-lg p-2 text-white" aria-label="Search"><Search className="h-8 w-8" /></Link>
          <Link to="/settings" className="rounded-lg p-2 text-white" aria-label="Settings"><Settings className="h-8 w-8" /></Link>
          <Button variant="ghost" size="icon" onClick={signOut} className="h-10 w-10 text-white hover:bg-white/10" aria-label="Sign out"><LogOut className="h-7 w-7" /></Button>
        </div>
        {mobileMenuOpen && (
          <div className="absolute left-0 right-0 top-full z-40 border-b-2 border-[#22C55E] bg-[#061936] p-3 shadow-xl">
            <div className="grid grid-cols-2 gap-2">
              <Link onClick={() => setMobileMenuOpen(false)} to="/feed" className="rounded-xl p-3 font-semibold text-white hover:bg-white/10"><Home className="mr-2 inline h-5 w-5" />Home</Link>
              <Link onClick={() => setMobileMenuOpen(false)} to="/reels" className="rounded-xl p-3 font-semibold text-white hover:bg-white/10"><Clapperboard className="mr-2 inline h-5 w-5" />Reels</Link>
              <Link onClick={() => setMobileMenuOpen(false)} to="/explore" className="rounded-xl p-3 font-semibold text-white hover:bg-white/10"><Search className="mr-2 inline h-5 w-5" />Explore</Link>
              <Link onClick={() => setMobileMenuOpen(false)} to="/settings" className="rounded-xl p-3 font-semibold text-white hover:bg-white/10"><Settings className="mr-2 inline h-5 w-5" />Settings</Link>
              {isStaff && <Link onClick={() => setMobileMenuOpen(false)} to="/admin" className="rounded-xl p-3 font-semibold text-white hover:bg-white/10"><ShieldCheck className="mr-2 inline h-5 w-5" />Admin</Link>}
              {me && <Link onClick={() => setMobileMenuOpen(false)} to="/u/$username" params={{ username: me.username }} className="rounded-xl p-3 font-semibold text-white hover:bg-white/10"><UserAvatar profile={me} size={22} /> <span className="ml-2">Profile</span></Link>}
              <div className="flex items-center gap-2 rounded-xl p-3 text-white"><AccountSwitcher meId={userId} username={me?.username} /><span className="text-sm">Switch account</span></div>
              <div className="rounded-xl p-3 text-white"><ThemeToggle withLabel /></div>
            </div>
          </div>
        )}
      </header>
