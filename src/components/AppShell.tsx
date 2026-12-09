import { Link, useNavigate, getRouteApi, useRouterState } from "@tanstack/react-router";
import logo from "@/assets/atfun-logo.webp";
import { useQueryClient } from "@tanstack/react-query";
import {
  Home,
  Search,
  PlusSquare,
  MessageCircle,
  LogOut,
  Bookmark,
  Users,
  ShieldCheck,
  Bot,
  Clapperboard,
  Menu,
  Settings,
  X,
  EyeOff,
} from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useIsStaff, useMe, useMyRestriction } from "@/lib/atfun";
import { UserAvatar } from "./UserAvatar";
import { ThemeToggle, useSyncedTheme } from "./ThemeToggle";
import { NotificationBell } from "./NotificationBell";
import { AccountSwitcher } from "./AccountSwitcher";
import { forgetAccount } from "@/lib/account-vault";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";

const navCls =
  "flex flex-col items-center gap-0.5 rounded-xl p-2 text-muted-foreground transition-colors hover:text-foreground md:flex-row md:gap-3 md:px-4 md:py-3 md:text-base";
const activeCls = { className: `${navCls} text-primary md:bg-accent` };
const bottomCls =
  "flex min-w-0 flex-col items-center justify-center gap-0.5 px-0 py-1.5 text-center text-[8px] font-semibold leading-[10px] text-white/80 transition-colors hover:text-white min-[390px]:text-[9px]";
const bottomActive = { className: `${bottomCls} bg-white/10 text-white` };

export function AppShell({ children }: { children: ReactNode }) {
  const { userId } = getRouteApi("/_authenticated").useRouteContext();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { data: me } = useMe();
  useSyncedTheme(me?.theme_preference);
  const { data: isStaff } = useIsStaff(userId);
  const { data: restriction } = useMyRestriction(userId);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pageTitle = (() => {
    if (pathname === "/feed" || pathname === "/") return "Home";
    if (pathname.startsWith("/u/")) return "Profile";
    if (pathname.startsWith("/chat/")) return "Messages";
    if (pathname.startsWith("/group-chat/")) return "Group Chat";
    const labels: Record<string, string> = {
      "/reels": "Reels",
      "/new": "Create",
      "/inbox": "Chats",
      "/groups": "Private Groups",
      "/public-groups": "Public Groups",
      "/communities": "Communities",
      "/channels": "Public Channels",
      "/calls": "Call",
      "/ai": "ATFUN AI",
      "/notifications": "Notifications",
      "/explore": "Explore",
      "/settings": "Settings",
      "/saved": "Saved Posts",
      "/hidden": "Hidden Posts",
      "/admin": "Admin",
      "/guidelines": "Guidelines",
      "/privacy": "Privacy",
    };
    return (
      labels[pathname] ??
      (pathname
        .split("/")
        .filter(Boolean)
        .pop()
        ?.replace(/[-_]/g, " ")
        .replace(/\b\w/g, (s) => s.toUpperCase()) ||
        "ATFUN")
    );
  })();
  const isHome = pathname === "/feed" || pathname === "/";
  const isReels = pathname === "/reels";
  const isChatsDestination =
    pathname === "/inbox" ||
    pathname.startsWith("/chat/") ||
    pathname === "/groups" ||
    pathname.startsWith("/group-chat/") ||
    pathname === "/public-groups" ||
    pathname === "/channels" ||
    pathname === "/calls" ||
    pathname === "/communities";
  const isNotificationsDestination = pathname === "/notifications";
  const isAiDestination = pathname === "/ai";
  const destinationHeaderClass = isChatsDestination
    ? "bg-gradient-to-r from-[#065f46] to-[#022c22]"
    : isNotificationsDestination
      ? "bg-gradient-to-r from-[#241044] to-[#10091f]"
      : isAiDestination
        ? "bg-gradient-to-r from-[#071326] via-[#11102d] to-[#1b1035]"
        : "bg-[#061936]";
  const destinationBackground = isChatsDestination
    ? "bg-gradient-to-br from-[#064e3b] via-[#065f46] to-[#022c22]"
    : isNotificationsDestination
      ? "bg-gradient-to-br from-[#241044] via-[#1b1035] to-[#10091f]"
      : isAiDestination
        ? "bg-[#050817]"
        : "";
  const aiBackgroundStyle = isAiDestination ? { backgroundImage: "none" } : undefined;

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await forgetAccount(userId);
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen md:flex">
      <aside
        className={cn(
          "hidden w-64 shrink-0 flex-col gap-2 border-r-2 border-ink p-6 md:sticky md:top-0 md:h-screen",
          isReels ? "md:hidden" : "md:flex",
        )}
      >
        <Link to="/feed" className="mb-6 flex items-center gap-2">
          <img
            src={logo}
            alt="ATFUN"
            className="h-12 w-auto max-w-[150px] object-contain"
            width={150}
            height={84}
          />
        </Link>
        <Link to="/feed" className={navCls} activeProps={activeCls}>
          <Home className="h-6 w-6" /> Home
        </Link>
        <Link to="/explore" className={navCls} activeProps={activeCls}>
          <Search className="h-6 w-6" /> Explore
        </Link>
        <Link to="/saved" className={navCls} activeProps={activeCls}>
          <Bookmark className="h-6 w-6" /> Saved posts
        </Link>
        <Link to="/hidden" className={navCls} activeProps={activeCls}>
          <EyeOff className="h-6 w-6" /> Hidden posts
        </Link>
        <Link to="/communities" className={navCls} activeProps={activeCls}>
          <Users className="h-6 w-6" /> Communities
        </Link>
        <Link to="/reels" className={navCls} activeProps={activeCls}>
          <Clapperboard className="h-6 w-6" /> Reels
        </Link>
        <Link to="/new" className={navCls} activeProps={activeCls}>
          <PlusSquare className="h-6 w-6" /> Create
        </Link>
        <Link to="/inbox" className={navCls} activeProps={activeCls}>
          <MessageCircle className="h-6 w-6" /> Chats
        </Link>
        <Link to="/ai" className={navCls} activeProps={activeCls}>
          <Bot className="h-6 w-6" /> ATFUN AI
        </Link>
        <Link to="/notifications" className={navCls} activeProps={activeCls}>
          <NotificationBell userId={userId} /> Notifications
        </Link>
        {me && (
          <Link
            to="/u/$username"
            params={{ username: me.username }}
            className={navCls}
            activeProps={activeCls}
          >
            <UserAvatar profile={me} size={26} /> Profile
          </Link>
        )}
        {isStaff && (
          <Link to="/admin" className={navCls} activeProps={activeCls}>
            <ShieldCheck className="h-6 w-6" /> Admin
          </Link>
        )}
        <AccountSwitcher
          meId={userId}
          username={me?.username}
          className={`${navCls} mt-auto`}
          withLabel
        />
        <ThemeToggle className={navCls} withLabel />
        <div className="flex gap-3 px-4 text-xs text-muted-foreground">
          <Link to="/guidelines">Guidelines</Link>
          <Link to="/privacy">Privacy</Link>
        </div>
        <Button variant="ghost" onClick={signOut} className={`${navCls} h-auto justify-start`}>
          <LogOut className="h-5 w-5" /> Sign out
        </Button>
      </aside>

      <header
        className={`${isReels ? "hidden" : "sticky top-0"} z-30 flex min-h-[58px] items-center justify-between gap-2 border-b-2 border-[#22C55E] ${destinationHeaderClass} px-3 py-2 text-white md:hidden`}
      >
        {!isHome ? (
          <>
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <button
                type="button"
                onClick={() => navigate({ to: "/feed" })}
                aria-label="Back to Home"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white hover:bg-white/10"
              >
                <span className="text-3xl font-black leading-none">←</span>
              </button>
              <h1 className="truncate text-lg font-extrabold tracking-tight">{pageTitle}</h1>
            </div>
            <Link to="/feed" aria-label="ATFUN home" className="shrink-0">
              <img
                src={logo}
                alt="ATFUN"
                className="h-11 w-auto max-w-[112px] object-contain"
                width={112}
                height={63}
              />
            </Link>
          </>
        ) : (
          <>
            <div className="flex min-w-0 flex-1 items-center gap-1">
              <button
                type="button"
                onClick={() => setMobileMenuOpen((open) => !open)}
                className="flex w-10 shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg px-0.5 py-1 text-[#22C55E]"
                aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                <span className="text-[9px] font-extrabold tracking-wider text-white">MENU</span>
              </button>
              <Link to="/feed" className="flex min-w-0 items-center gap-1">
                <img
                  src={logo}
                  alt="ATFUN"
                  className="h-11 w-auto max-w-[112px] shrink-0 object-contain"
                  width={112}
                  height={63}
                />
              </Link>
            </div>
            <div className="flex shrink-0 items-center gap-0">
              <Link to="/explore" className="rounded-lg p-1.5 text-white" aria-label="Search">
                <Search className="h-6 w-6" />
              </Link>
              <Link to="/settings" className="rounded-lg p-1.5 text-white" aria-label="Settings">
                <Settings className="h-6 w-6" />
              </Link>
              <Button
                variant="ghost"
                size="icon"
                onClick={signOut}
                className="h-8 w-8 text-white hover:bg-white/10"
                aria-label="Sign out"
              >
                <LogOut className="h-6 w-6" />
              </Button>
            </div>
            {mobileMenuOpen && (
              <div className="absolute left-0 right-0 top-full z-40 border-b-2 border-red-400 bg-[#7f1d1d] p-3 shadow-xl">
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    onClick={() => setMobileMenuOpen(false)}
                    to="/feed"
                    className="rounded-xl p-3 font-semibold text-white hover:bg-red-500/40"
                  >
                    <Home className="mr-2 inline h-5 w-5" />
                    Home
                  </Link>
                  <Link
                    onClick={() => setMobileMenuOpen(false)}
                    to="/reels"
                    className="rounded-xl p-3 font-semibold text-white hover:bg-white/10"
                  >
                    <Clapperboard className="mr-2 inline h-5 w-5" />
                    Reels
                  </Link>
                  <Link
                    onClick={() => setMobileMenuOpen(false)}
                    to="/explore"
                    className="rounded-xl p-3 font-semibold text-white hover:bg-white/10"
                  >
                    <Search className="mr-2 inline h-5 w-5" />
                    Explore
                  </Link>
                  <Link
                    onClick={() => setMobileMenuOpen(false)}
                    to="/saved"
                    className="rounded-xl p-3 font-semibold text-white hover:bg-white/10"
                  >
                    <Bookmark className="mr-2 inline h-5 w-5" />
                    Saved posts
                  </Link>
                  <Link
                    onClick={() => setMobileMenuOpen(false)}
                    to="/hidden"
                    className="rounded-xl p-3 font-semibold text-white hover:bg-white/10"
                  >
                    <EyeOff className="mr-2 inline h-5 w-5" />
                    Hidden posts
                  </Link>
                  <Link
                    onClick={() => setMobileMenuOpen(false)}
                    to="/communities"
                    className="rounded-xl p-3 font-semibold text-white hover:bg-white/10"
                  >
                    <Users className="mr-2 inline h-5 w-5" />
                    Communities
                  </Link>
                  <Link
                    onClick={() => setMobileMenuOpen(false)}
                    to="/settings"
                    className="rounded-xl p-3 font-semibold text-white hover:bg-white/10"
                  >
                    <Settings className="mr-2 inline h-5 w-5" />
                    Settings
                  </Link>
                  {isStaff && (
                    <Link
                      onClick={() => setMobileMenuOpen(false)}
                      to="/admin"
                      className="rounded-xl p-3 font-semibold text-white hover:bg-white/10"
                    >
                      <ShieldCheck className="mr-2 inline h-5 w-5" />
                      Admin
                    </Link>
                  )}
                  {me && (
                    <Link
                      onClick={() => setMobileMenuOpen(false)}
                      to="/u/$username"
                      params={{ username: me.username }}
                      className="flex items-center rounded-xl p-3 font-semibold text-white hover:bg-red-500/40"
                    >
                      <UserAvatar profile={me} size={22} />
                      <span className="ml-2">Profile</span>
                    </Link>
                  )}
                  <div className="flex items-center gap-2 rounded-xl p-3 text-white">
                    <AccountSwitcher meId={userId} username={me?.username} />
                    <span className="text-sm">Switch account</span>
                  </div>
                  <div className="rounded-xl p-3 text-white">
                    <ThemeToggle withLabel />
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </header>

      <main
        className={`${isReels ? "h-[100dvh] min-h-0 overflow-hidden pb-0" : "min-h-[calc(100dvh-122px)] pb-24"} w-full max-w-none flex-1 px-0 pt-0 md:min-h-screen md:overflow-visible md:px-0 md:pb-10 md:pt-0 ${destinationBackground}`}
        style={aiBackgroundStyle}
      >
        {!isHome && !isReels && (
          <div
            className={`sticky top-0 z-20 hidden min-h-[64px] items-center justify-between border-b-2 border-[#22C55E] ${destinationHeaderClass} px-6 text-white md:flex`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => navigate({ to: "/feed" })}
                aria-label="Back to Home"
                className="flex h-10 w-10 items-center justify-center rounded-lg text-white hover:bg-white/10"
              >
                <span className="text-3xl font-black leading-none">←</span>
              </button>
              <h1 className="truncate text-xl font-extrabold">{pageTitle}</h1>
            </div>
            <Link to="/feed" aria-label="ATFUN home">
              <img
                src={logo}
                alt="ATFUN"
                className="h-11 w-auto max-w-[112px] object-contain"
                width={112}
                height={63}
              />
            </Link>
          </div>
        )}
        {restriction && (
          <div
            role="alert"
            className="mb-4 rounded-2xl border-2 border-destructive bg-card p-4 text-sm"
          >
            <p className="font-bold text-destructive">Your account is restricted</p>
            <p className="mt-1">
              Reason: {restriction.reason}.{" "}
              {restriction.until
                ? `Until ${new Date(restriction.until).toLocaleDateString()}.`
                : "Until further notice."}{" "}
              You can still browse, but can't post, comment, follow or message.
            </p>
          </div>
        )}
        {children}
      </main>

      {!isReels && (
        <nav
          aria-label="Main navigation"
          className="bottom-navigation fixed inset-x-0 bottom-0 z-30 grid min-h-[58px] grid-cols-7 items-stretch border-t-2 border-[#22C55E] bg-[#061936] pb-[env(safe-area-inset-bottom)] md:hidden"
        >
          <Link to="/feed" className={bottomCls} activeProps={bottomActive} aria-label="Home">
            <Home className="h-6 w-6" />
            <span>Home</span>
          </Link>
          <Link to="/reels" className={bottomCls} activeProps={bottomActive} aria-label="Reels">
            <Clapperboard className="h-6 w-6" />
            <span>Reels</span>
          </Link>
          <Link to="/new" className={bottomCls} activeProps={bottomActive} aria-label="Create">
            <PlusSquare className="h-6 w-6" />
            <span>Create</span>
          </Link>
          <Link to="/inbox" className={bottomCls} activeProps={bottomActive} aria-label="Chats">
            <MessageCircle className="h-6 w-6" />
            <span>CHATS</span>
          </Link>
          <Link to="/ai" className={bottomCls} activeProps={bottomActive} aria-label="ATFUN AI">
            <Bot className="h-6 w-6" />
            <span>ATFUN AI</span>
          </Link>
          <Link
            to="/notifications"
            className={bottomCls}
            activeProps={bottomActive}
            aria-label="Notifications"
          >
            <NotificationBell userId={userId} />
            <span>Notifications</span>
          </Link>
          {me && (
            <Link
              to="/u/$username"
              params={{ username: me.username }}
              className={bottomCls}
              activeProps={bottomActive}
              aria-label="Profile"
            >
              <UserAvatar profile={me} size={23} />
              <span>Profile</span>
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
