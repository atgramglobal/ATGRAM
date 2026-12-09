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
  LockKeyhole,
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

const bottomCls =
  "flex min-w-0 min-h-[64px] flex-col items-center justify-center gap-[3px] px-px py-2 text-center text-[11px] font-medium leading-[1.15] text-white transition-colors hover:text-white";
const bottomActive = { className: `${bottomCls} bg-white/25` };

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
  const [menuSearch, setMenuSearch] = useState("");
  const isReels = pathname === "/reels";
  const menuItems = [
    {
      to: "/feed",
      label: "Home",
      icon: <Home className="h-8 w-8" />,
      theme: "from-blue-800 to-sky-500",
    },
    {
      to: "/reels",
      label: "Reels",
      icon: <Clapperboard className="h-8 w-8" />,
      theme: "from-fuchsia-800 to-pink-500",
    },
    {
      to: "/new",
      label: "Create",
      icon: <PlusSquare className="h-8 w-8" />,
      theme: "from-emerald-800 to-green-500",
    },
    {
      to: "/inbox",
      label: "Messages",
      icon: <MessageCircle className="h-8 w-8" />,
      theme: "from-indigo-800 to-violet-500",
    },
    {
      to: "/ai",
      label: "ATFUN AI",
      icon: <Bot className="h-8 w-8" />,
      theme: "from-violet-900 to-purple-500",
    },
    {
      to: "/notifications",
      label: "Notifications",
      icon: <NotificationBell userId={userId} />,
      theme: "from-orange-800 to-amber-500",
    },
    {
      to: "/explore",
      label: "Explore",
      icon: <Search className="h-8 w-8" />,
      theme: "from-cyan-800 to-teal-500",
    },
    {
      to: "/saved",
      label: "Saved posts",
      icon: <Bookmark className="h-8 w-8" />,
      theme: "from-rose-900 to-red-500",
    },
    {
      to: "/hidden",
      label: "Hidden posts",
      icon: <EyeOff className="h-8 w-8" />,
      theme: "from-slate-700 to-slate-500",
    },
    {
      to: "/communities",
      label: "Communities",
      icon: <Users className="h-8 w-8" />,
      theme: "from-teal-900 to-cyan-500",
    },
    {
      to: "/groups",
      label: "Private Groups",
      icon: <Users className="h-8 w-8" />,
      theme: "from-blue-900 to-indigo-500",
    },
    {
      to: "/public-groups",
      label: "Public Groups",
      icon: <Users className="h-8 w-8" />,
      theme: "from-sky-900 to-blue-500",
    },
    {
      to: "/channels",
      label: "Public Channels",
      icon: <MessageCircle className="h-8 w-8" />,
      theme: "from-purple-900 to-fuchsia-500",
    },
    {
      to: "/calls",
      label: "Call",
      icon: <MessageCircle className="h-8 w-8" />,
      theme: "from-green-900 to-lime-500",
    },
    {
      to: "/settings",
      label: "Settings",
      icon: <Settings className="h-8 w-8" />,
      theme: "from-slate-800 to-zinc-500",
    },
  ] as const;
  const filteredMenuItems = menuItems
    .filter((item) => item.label.toLowerCase().includes(menuSearch.trim().toLowerCase()))
    .sort((a, b) => a.label.localeCompare(b.label));

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await forgetAccount(userId);
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen md:flex">
      <header
        className={`${isReels ? "hidden" : "fixed"} inset-x-0 top-[env(safe-area-inset-top)] z-[1000] h-16 border-b-[3px] border-[#0b315c] bg-[#071b36] text-white`}
      >
        <div className="mx-auto flex h-16 w-full max-w-[480px] items-center gap-2 px-3">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            className="flex h-[34px] w-[34px] items-center justify-center rounded-lg text-[#22c55e] hover:bg-white/10"
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
          <Link to="/feed" className="flex h-11 min-w-0 items-center gap-1 overflow-hidden">
            <img
              src={logo}
              alt="ATFUN"
              className="atfun-logo-badge h-[34px] w-[34px] shrink-0 rounded-full object-contain"
              width={34}
              height={34}
            />
            <span className="truncate text-[19px] font-black tracking-[0.7px] text-white max-[360px]:text-base">
              ATFUN
            </span>
          </Link>
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <Link
              to="/explore"
              aria-label="Explore"
              title="Explore"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-white hover:bg-white/10"
            >
              <Search className="h-5 w-5" />
            </Link>
            <Link
              to="/settings"
              aria-label="Settings"
              title="Settings"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-white hover:bg-white/10"
            >
              <Settings className="h-5 w-5" />
            </Link>
            <AccountSwitcher
              meId={userId}
              username={me?.username}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-white hover:bg-white/10"
            />
          </div>
        </div>
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-[1100] bg-black/55"
            role="presentation"
            onClick={() => setMobileMenuOpen(false)}
          >
            <aside
              aria-label="Menu"
              className="absolute inset-y-0 left-0 flex h-full w-[min(78vw,300px)] max-w-[300px] flex-col overflow-hidden border-r-[3px] border-[#22c55e] bg-card text-foreground shadow-xl"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex min-h-[58px] shrink-0 items-center justify-between bg-[#0ea5e9] px-4 py-3 text-[22px] font-extrabold text-white">
                Menu
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-white hover:bg-white/15"
                  aria-label="Close menu"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[calc(24px+env(safe-area-inset-bottom))]">
                <div className="px-3 pb-2 pt-3">
                  <label htmlFor="atfun-menu-search" className="mb-2 block text-sm font-bold">
                    Find a feature
                  </label>
                  <input
                    id="atfun-menu-search"
                    type="search"
                    value={menuSearch}
                    onChange={(event) => setMenuSearch(event.target.value)}
                    placeholder="Search any feature…"
                    autoComplete="off"
                    className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  />
                  <p
                    className="mt-1.5 text-xs text-muted-foreground"
                    role="status"
                    aria-live="polite"
                  >
                    {filteredMenuItems.length} menu sections available
                  </p>
                </div>
                <nav
                  aria-label="Menu destinations"
                  className="grid grid-cols-3 items-stretch gap-2 p-2.5"
                >
                  {filteredMenuItems.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => {
                        setMobileMenuOpen(false);
                        setMenuSearch("");
                      }}
                      className={`flex min-h-[108px] min-w-0 flex-col items-center justify-start gap-2 overflow-hidden rounded-[14px] border border-white/35 bg-gradient-to-br ${item.theme} px-1.5 py-2.5 text-center text-white shadow-md transition-transform active:scale-[0.97]`}
                    >
                      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-[14px] border border-white/25 bg-white/15 text-white shadow-sm">
                        {item.icon}
                      </span>
                      <span className="w-full break-words text-[11px] font-bold leading-tight [text-shadow:0_1px_3px_rgba(0,0,0,0.5)]">
                        {item.label}
                      </span>
                    </Link>
                  ))}
                  {me && "Profile".toLowerCase().includes(menuSearch.trim().toLowerCase()) && (
                    <Link
                      to="/u/$username"
                      params={{ username: me.username }}
                      onClick={() => {
                        setMobileMenuOpen(false);
                        setMenuSearch("");
                      }}
                      className="flex min-h-[108px] min-w-0 flex-col items-center justify-start gap-2 overflow-hidden rounded-[14px] border border-white/35 bg-gradient-to-br from-red-900 to-rose-500 px-1.5 py-2.5 text-center text-white shadow-md active:scale-[0.97]"
                    >
                      <span className="grid h-12 w-12 place-items-center rounded-[14px] border border-white/25 bg-white/15">
                        <UserAvatar profile={me} size={34} />
                      </span>
                      <span className="w-full break-words text-[11px] font-bold leading-tight">
                        Profile
                      </span>
                    </Link>
                  )}
                  {isStaff && "Admin".toLowerCase().includes(menuSearch.trim().toLowerCase()) && (
                    <Link
                      to="/admin"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        setMenuSearch("");
                      }}
                      className="flex min-h-[108px] min-w-0 flex-col items-center justify-start gap-2 overflow-hidden rounded-[14px] border border-white/35 bg-gradient-to-br from-slate-900 to-violet-500 px-1.5 py-2.5 text-center text-white shadow-md active:scale-[0.97]"
                    >
                      <span className="grid h-12 w-12 place-items-center rounded-[14px] border border-white/25 bg-white/15">
                        <ShieldCheck className="h-8 w-8" />
                      </span>
                      <span className="w-full break-words text-[11px] font-bold leading-tight">
                        Admin
                      </span>
                    </Link>
                  )}
                </nav>
                {filteredMenuItems.length === 0 &&
                  !(me && "Profile".toLowerCase().includes(menuSearch.trim().toLowerCase())) &&
                  !(isStaff && "Admin".toLowerCase().includes(menuSearch.trim().toLowerCase())) && (
                    <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                      No matching features. Try another search.
                    </p>
                  )}
                <div className="mx-3 my-2 border-t border-border" />
                <div className="space-y-1 px-3 pb-4">
                  <AccountSwitcher meId={userId} username={me?.username} withLabel />
                  <ThemeToggle withLabel />
                  <button
                    type="button"
                    onClick={() => void signOut()}
                    className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-2 text-base font-medium text-destructive hover:bg-accent"
                  >
                    <LogOut className="h-6 w-6" />
                    Sign out
                  </button>
                  <div className="flex gap-4 px-3 py-3 text-sm text-muted-foreground">
                    <Link to="/guidelines" onClick={() => setMobileMenuOpen(false)}>
                      Guidelines
                    </Link>
                    <Link to="/privacy" onClick={() => setMobileMenuOpen(false)}>
                      Privacy
                    </Link>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        )}
      </header>

      <main
        className={`${isReels ? "h-[100dvh] min-h-0 overflow-hidden pb-0" : "min-h-[calc(100dvh-140px)] pb-[calc(76px+env(safe-area-inset-bottom)+18px)] pt-[calc(64px+env(safe-area-inset-top))]"} w-full max-w-none flex-1 px-0 md:min-h-0 md:overflow-visible md:px-0 md:pb-[calc(76px+env(safe-area-inset-bottom)+18px)] md:pt-[calc(64px+env(safe-area-inset-top))]`}
      >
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
          className="bottom-navigation fixed inset-x-0 bottom-0 z-[1000] min-h-[calc(76px+env(safe-area-inset-bottom))] border-t-[3px] border-[#0b315c] bg-[#071b36]"
        >
          <div className="mx-auto grid min-h-[76px] w-full max-w-[480px] grid-cols-7 items-stretch">
            <Link to="/feed" className={bottomCls} activeProps={bottomActive} aria-label="Home">
              <Home className="h-[27px] w-[27px]" />
              <span>Home</span>
            </Link>
            <Link to="/reels" className={bottomCls} activeProps={bottomActive} aria-label="Reels">
              <Clapperboard className="h-[27px] w-[27px]" />
              <span>Reels</span>
            </Link>
            <Link to="/new" className={bottomCls} activeProps={bottomActive} aria-label="Create">
              <PlusSquare className="h-[27px] w-[27px]" />
              <span>Create</span>
            </Link>
            <Link
              to="/inbox"
              className={bottomCls}
              activeProps={bottomActive}
              aria-label="Messages"
            >
              <MessageCircle className="h-[27px] w-[27px]" />
              <span>Messages</span>
            </Link>
            <Link to="/ai" className={bottomCls} activeProps={bottomActive} aria-label="ATFUN AI">
              <Bot className="h-[27px] w-[27px]" />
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
                <UserAvatar profile={me} size={27} />
                <span>Profile</span>
              </Link>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}
