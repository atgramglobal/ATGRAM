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
  const isReels = pathname === "/reels";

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
        className={`${isReels ? "hidden" : "fixed"} inset-x-0 top-[env(safe-area-inset-top)] z-[1000] h-[calc(64px+env(safe-area-inset-top))] border-b-[3px] border-[#0b315c] bg-[#071b36] text-white`}
      >
        <div className="mx-auto grid h-16 w-full max-w-[480px] grid-cols-[34px_minmax(0,1fr)_repeat(6,34px)] items-center gap-[3px] px-2 max-[360px]:gap-px max-[360px]:px-[5px]">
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
              className="h-[34px] w-[34px] shrink-0 rounded-full object-contain"
              width={34}
              height={34}
            />
            <span className="truncate text-[19px] font-black tracking-[0.7px] text-white max-[360px]:text-base">
              ATFUN
            </span>
          </Link>
          <Link
            to="/explore"
            className="flex h-[34px] w-[34px] items-center justify-center rounded-lg text-white hover:bg-white/10"
            aria-label="Explore"
            title="Explore"
          >
            <Search className="h-[22px] w-[22px]" />
          </Link>
          <Link
            to="/settings"
            className="flex h-[34px] w-[34px] items-center justify-center rounded-lg text-white hover:bg-white/10"
            aria-label="Safety Center — settings"
            title="Safety Center"
          >
            <ShieldCheck className="h-[22px] w-[22px]" />
          </Link>
          <Link
            to="/settings"
            className="flex h-[34px] w-[34px] items-center justify-center rounded-lg text-white hover:bg-white/10"
            aria-label="Security and privacy checkup — settings"
            title="Security and privacy checkup"
          >
            <LockKeyhole className="h-[21px] w-[21px]" />
          </Link>
          <Link
            to="/settings"
            className="flex h-[34px] w-[34px] items-center justify-center rounded-lg text-white hover:bg-white/10"
            aria-label="Settings"
            title="Settings"
          >
            <Settings className="h-[22px] w-[22px]" />
          </Link>
          <Link
            to="/explore"
            className="flex h-[34px] w-[34px] items-center justify-center rounded-lg text-white hover:bg-white/10"
            aria-label="Friends"
            title="Friends"
          >
            <Users className="h-[22px] w-[22px]" />
          </Link>
          <AccountSwitcher
            meId={userId}
            username={me?.username}
            className="flex h-[34px] w-[34px] items-center justify-center rounded-lg text-white hover:bg-white/10"
          />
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
              <div className="flex min-h-[58px] shrink-0 items-center justify-between bg-[#0ea5e9] px-4 py-3 text-xl font-extrabold text-white">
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
              <nav
                aria-label="Menu destinations"
                className="min-h-0 flex-1 space-y-1 overflow-y-auto p-3"
              >
                {(
                  [
                    { to: "/feed", label: "Home", icon: <Home className="h-6 w-6" /> },
                    { to: "/reels", label: "Reels", icon: <Clapperboard className="h-6 w-6" /> },
                    { to: "/new", label: "Create", icon: <PlusSquare className="h-6 w-6" /> },
                    {
                      to: "/inbox",
                      label: "Messages",
                      icon: <MessageCircle className="h-6 w-6" />,
                    },
                    { to: "/ai", label: "ATFUN AI", icon: <Bot className="h-6 w-6" /> },
                    {
                      to: "/notifications",
                      label: "Notifications",
                      icon: <NotificationBell userId={userId} />,
                    },
                    { to: "/explore", label: "Explore", icon: <Search className="h-6 w-6" /> },
                    { to: "/saved", label: "Saved posts", icon: <Bookmark className="h-6 w-6" /> },
                    { to: "/hidden", label: "Hidden posts", icon: <EyeOff className="h-6 w-6" /> },
                    {
                      to: "/communities",
                      label: "Communities",
                      icon: <Users className="h-6 w-6" />,
                    },
                    { to: "/groups", label: "Private Groups", icon: <Users className="h-6 w-6" /> },
                    {
                      to: "/public-groups",
                      label: "Public Groups",
                      icon: <Users className="h-6 w-6" />,
                    },
                    {
                      to: "/channels",
                      label: "Public Channels",
                      icon: <MessageCircle className="h-6 w-6" />,
                    },
                    { to: "/calls", label: "Call", icon: <MessageCircle className="h-6 w-6" /> },
                    { to: "/settings", label: "Settings", icon: <Settings className="h-6 w-6" /> },
                  ] as const
                ).map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-12 items-center gap-3 rounded-xl px-3 py-2 text-base font-medium hover:bg-accent"
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center">
                      {item.icon}
                    </span>
                    {item.label}
                  </Link>
                ))}
                {me && (
                  <Link
                    to="/u/$username"
                    params={{ username: me.username }}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-12 items-center gap-3 rounded-xl px-3 py-2 text-base font-medium hover:bg-accent"
                  >
                    <UserAvatar profile={me} size={26} />
                    Profile
                  </Link>
                )}
                {isStaff && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex min-h-12 items-center gap-3 rounded-xl px-3 py-2 text-base font-medium hover:bg-accent"
                  >
                    <ShieldCheck className="h-6 w-6" />
                    Admin
                  </Link>
                )}
                <div className="my-2 border-t border-border" />
                <AccountSwitcher meId={userId} username={me?.username} withLabel />
                <ThemeToggle withLabel />
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="flex min-h-12 items-center gap-3 rounded-xl px-3 py-2 text-base font-medium text-destructive hover:bg-accent"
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
              </nav>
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
