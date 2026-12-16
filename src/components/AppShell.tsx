import { Link, getRouteApi, useNavigate, useRouterState } from "@tanstack/react-router";
import logo from "@/assets/atfun-emblem.svg";
import {
  Home,
  PlusSquare,
  MessageCircle,
  Bot,
  Grid3X3,
  Menu,
  X,
  Wifi,
  Signal,
  Gauge,
  Megaphone,
  BookOpenText,
  Building2,
  ShoppingBag,
  UsersRound,
  ShieldCheck,
  Music2,
  Newspaper,
  BadgeCheck,
  ChartNoAxesCombined,
  Gamepad2,
  CloudSun,
  Search,
} from "lucide-react";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useIsStaff, useMe, useMyRestriction } from "@/lib/atfun";
import { UserAvatar } from "./UserAvatar";
import { useSyncedTheme } from "./ThemeToggle";
import { IncomingCallAlerts } from "./IncomingCallAlerts";
import { NotificationBell } from "./NotificationBell";

const bottomCls =
  "flex min-w-0 min-h-[44px] flex-col items-center justify-center gap-px px-px py-0.5 text-center text-[9px] font-extrabold leading-none text-black transition-colors hover:text-black dark:text-white dark:hover:text-white";
const bottomActive = { className: `${bottomCls} bg-black/10 dark:bg-white/25` };

const menuItems = [
  {
    key: "advertise",
    label: "ATFUN ADVERTISEMENTS",
    icon: Megaphone,
    search: "advertising ads paid campaigns promotions sponsored posts reels",
    gradient: "linear-gradient(135deg,#7f1d1d,#dc2626 52%,#f97316)",
  },
  {
    key: "articles",
    label: "ARTICLES",
    icon: BookOpenText,
    search: "articles books written publications",
    gradient: "linear-gradient(135deg,#1e3a8a,#2563eb 55%,#93c5fd)",
  },
  {
    key: "office",
    label: "ATFUN OFFICE",
    icon: Building2,
    search: "documents productivity office",
    gradient: "linear-gradient(135deg,#334155,#64748b 55%,#94a3b8)",
  },
  {
    key: "shopping",
    label: "ATFUN SHOPPING",
    icon: ShoppingBag,
    search: "marketplace buy sell products sellers global orders",
    gradient: "linear-gradient(135deg,#713b12,#a85a18 48%,#d99a35)",
  },
  {
    key: "communities",
    label: "COMMUNITIES & EVENTS",
    icon: UsersRound,
    search: "communities groups events gatherings",
    gradient: "linear-gradient(135deg,#164e63,#0891b2 55%,#67e8f9)",
  },
  {
    key: "founder",
    label: "FOUNDER COMMAND CENTER",
    icon: ShieldCheck,
    search: "founder command center private founder accounts",
    gradient: "linear-gradient(135deg,#111827,#374151 55%,#a78bfa)",
  },

  {
    key: "music",
    label: "MUSIC",
    icon: Music2,
    search: "music songs artists",
    gradient: "linear-gradient(135deg,#831843,#db2777 55%,#f9a8d4)",
  },
  {
    key: "news",
    label: "NEWS ALERTS",
    icon: Newspaper,
    search: "news updates headlines",
    gradient: "linear-gradient(135deg,#7c2d12,#ea580c 55%,#fdba74)",
  },
  {
    key: "verified",
    label: "VERIFIED BADGE",
    icon: BadgeCheck,
    search: "verified badge verification",
    gradient: "linear-gradient(135deg,#713f12,#ca8a04 55%,#fde047)",
  },
  {
    key: "world-data",
    label: "WORLD DATA & STATISTICS",
    icon: ChartNoAxesCombined,
    search: "world data statistics economy population indicators",
    gradient: "linear-gradient(135deg,#14532d,#15803d 55%,#facc15)",
  },
] as const;

const menuTools = [
  {
    key: "at-games",
    icon: Gamepad2,
    label: "AT Games",
    search: "casual games arcade tic tac toe memory match number challenge",
  },

  {
    key: "weather",
    icon: CloudSun,
    label: "Weather Forecast",
    search: "weather forecast temperature rain wind worldwide locations",
  },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const { userId } = getRouteApi("/_authenticated").useRouteContext();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isProfilePage = pathname.startsWith("/u/");
  const { data: me } = useMe();
  useSyncedTheme(me?.theme_preference);
  const { data: isStaff } = useIsStaff(userId);
  const { data: restriction } = useMyRestriction(userId);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [storyOverlayOpen, setStoryOverlayOpen] = useState(false);

  useEffect(() => {
    const handleStoryOverlay = (event: Event) => {
      setStoryOverlayOpen((event as CustomEvent<{ active: boolean }>).detail?.active === true);
    };
    window.addEventListener("atfun-story-overlay", handleStoryOverlay);
    return () => window.removeEventListener("atfun-story-overlay", handleStoryOverlay);
  }, []);
  const [menuSearch, setMenuSearch] = useState("");
  const [networkMode, setNetworkMode] = useState<"wifi" | "data" | "basic" | "offline">("data");

  useEffect(() => {
    type ConnectionInfo = EventTarget & {
      type?: string;
      effectiveType?: string;
      saveData?: boolean;
    };
    const nav = navigator as Navigator & {
      connection?: ConnectionInfo;
      mozConnection?: ConnectionInfo;
      webkitConnection?: ConnectionInfo;
    };
    const connection = nav.connection ?? nav.mozConnection ?? nav.webkitConnection;
    const updateNetworkMode = () => {
      if (!navigator.onLine) {
        setNetworkMode("offline");
        return;
      }
      if (connection?.type === "wifi") {
        setNetworkMode("wifi");
        return;
      }
      if (connection?.type === "cellular" && connection.saveData === true) {
        setNetworkMode("basic");
        return;
      }
      setNetworkMode(connection?.type === "cellular" ? "data" : "data");
    };
    updateNetworkMode();
    window.addEventListener("online", updateNetworkMode);
    window.addEventListener("offline", updateNetworkMode);
    connection?.addEventListener("change", updateNetworkMode);
    return () => {
      window.removeEventListener("online", updateNetworkMode);
      window.removeEventListener("offline", updateNetworkMode);
      connection?.removeEventListener("change", updateNetworkMode);
    };
  }, []);
  useEffect(() => {
    const applyAccessibility = () => {
      let preferences: Record<string, unknown> = {};
      try {
        preferences = JSON.parse(localStorage.getItem("atfun_settings_v1_" + userId) || "{}");
      } catch {
        preferences = {};
      }
      const root = document.documentElement;
      root.classList.toggle("atfun-high-contrast", preferences["highContrast"] === true);
      root.classList.toggle("atfun-underline-links", preferences["underlineLinks"] === true);
      root.classList.toggle("atfun-reduce-motion", preferences["reduceMotion"] === true);
      const textScale = preferences["textScale"];
      root.dataset["atfunTextSize"] =
        textScale === "small" || textScale === "large" ? textScale : "normal";
    };
    applyAccessibility();
    window.addEventListener("atfun-settings-update", applyAccessibility);
    window.addEventListener("storage", applyAccessibility);
    return () => {
      window.removeEventListener("atfun-settings-update", applyAccessibility);
      window.removeEventListener("storage", applyAccessibility);
    };
  }, [userId]);

  useEffect(() => {
    const key = "atfun_wellbeing_" + userId;
    let lastTick = Date.now();
    const tick = () => {
      const now = Date.now();
      const elapsed = Math.min(now - lastTick, 30_000);
      lastTick = now;
      if (document.visibilityState !== "visible" || !document.hasFocus()) return;
      const today = new Date().toISOString().slice(0, 10);
      let data = { day: today, ms: 0, goal: 120, quiet: false };
      try {
        const saved = localStorage.getItem(key);
        if (saved) data = { ...data, ...JSON.parse(saved) };
      } catch {
        // Keep tracking with safe defaults if local data is malformed.
      }
      if (data.day !== today) data = { ...data, day: today, ms: 0 };
      data.ms = Math.max(0, Number(data.ms) || 0) + elapsed;
      data.goal = Math.max(15, Math.min(480, Number(data.goal) || 120));
      try {
        localStorage.setItem(key, JSON.stringify(data));
        window.dispatchEvent(new CustomEvent("atfun-wellbeing-update", { detail: data }));
      } catch {
        // The app remains usable if browser storage is unavailable.
      }
    };
    const timer = window.setInterval(tick, 15_000);
    const resetClock = () => {
      lastTick = Date.now();
    };
    document.addEventListener("visibilitychange", resetClock);
    window.addEventListener("focus", resetClock);
    window.addEventListener("blur", resetClock);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", resetClock);
      window.removeEventListener("focus", resetClock);
      window.removeEventListener("blur", resetClock);
    };
  }, [userId]);

  const isHomePage = pathname === "/feed";
  const isNewsAlertsPage = pathname === "/menu/news";
  const isArticlesPage = pathname === "/menu/articles";
  const isReels = pathname === "/reels";
  const isAi = pathname === "/ai" || pathname.startsWith("/ai/");
  const founderProfileIds = new Set([
    "b0240f57-ed4c-461b-87aa-2f13304d9b01", // @ezrashamwama
    "616d6da3-b8d5-4a92-9ad9-766d9ed3999b", // @atgram
  ]);
  const visibleMenuItems = menuItems.filter(
    (item) => item.key !== "founder" || founderProfileIds.has(me?.id ?? ""),
  );
  const normalizedMenuQuery = menuSearch
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
  const matchesMenuSearch = (label: string, terms: string) => {
    const haystack = `${label} ${terms}`
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
    return normalizedMenuQuery
      .split(/\s+/)
      .filter(Boolean)
      .every((token) => haystack.includes(token));
  };
  const visibleMenuTools = menuTools.filter((item) => matchesMenuSearch(item.label, item.search));
  const visibleMenuEntries = [
    ...visibleMenuItems.filter((item) => matchesMenuSearch(item.label, item.search)),
    ...visibleMenuTools,
  ].sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: "base" }));
  const matchingMenuCount = visibleMenuEntries.length;

  return (
    <div className="min-h-screen md:flex">
      <IncomingCallAlerts userId={userId} />
      {isHomePage && !storyOverlayOpen && (
        <header className="fixed inset-x-0 top-[env(safe-area-inset-top)] z-[1000] h-10 border-b border-border bg-white text-black dark:border-black dark:bg-black dark:text-white">
          <div className="relative mx-auto flex h-10 w-full max-w-[480px] items-center justify-between px-2">
            <div className="flex min-w-0 items-center gap-1.5 text-[9px] font-black leading-none">
              {networkMode === "wifi" ? (
                <>
                  <Wifi className="h-4 w-4 shrink-0" strokeWidth={3} />
                  <span>WIFI</span>
                </>
              ) : networkMode === "basic" ? (
                <>
                  <Gauge className="h-4 w-4 shrink-0" strokeWidth={3} />
                  <span>BASIC MODE</span>
                </>
              ) : networkMode === "offline" ? (
                <>
                  <Signal className="h-4 w-4 shrink-0 opacity-60" strokeWidth={3} />
                  <span>OFFLINE</span>
                </>
              ) : (
                <>
                  <Signal className="h-4 w-4 shrink-0" strokeWidth={3} />
                  <span>DATA MODE</span>
                </>
              )}
              <Link
                to="/notifications"
                aria-label="Notifications"
                title="Notifications"
                className="ml-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-md hover:bg-black/10 dark:hover:bg-white/15"
              >
                <NotificationBell userId={userId} />
              </Link>
            </div>
            <Link
              to="/feed"
              className="absolute left-1/2 flex h-9 -translate-x-1/2 items-center gap-1 overflow-hidden"
            >
              <img
                src={logo}
                alt="ATFUN"
                className="atfun-logo-badge h-7 w-7 shrink-0 rounded-full object-contain"
                width={28}
                height={28}
              />
              <span className="truncate text-[16px] font-black tracking-[0.2px] lowercase text-black dark:text-white">
                atfun
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              aria-haspopup="dialog"
              aria-expanded={mobileMenuOpen}
              className="ml-auto flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-black hover:bg-black/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:text-white dark:hover:bg-white/15"
            >
              <Menu className="h-6 w-6" strokeWidth={3} />
            </button>
          </div>
          {mobileMenuOpen && (
            <div
              className="fixed inset-0 z-[1100] bg-black/55"
              role="presentation"
              onClick={() => setMobileMenuOpen(false)}
            >
              <aside
                aria-label="Menu"
                className="absolute inset-0 flex h-full w-full flex-col overflow-hidden bg-white pt-[env(safe-area-inset-top)] text-black dark:bg-black dark:text-white"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="flex min-h-[58px] shrink-0 items-center justify-between bg-blue-700 px-4 py-3 text-[22px] font-extrabold text-white">
                  Menu
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setMenuSearch("");
                    }}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-white hover:bg-white/15"
                    aria-label="Close menu"
                  >
                    <X className="h-6 w-6" />
                  </button>
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[calc(24px+env(safe-area-inset-bottom))]">
                  <div className="px-3 pb-1 pt-3">
                    <div className="relative">
                      <input
                        id="atfun-menu-search"
                        type="search"
                        value={menuSearch}
                        onChange={(event) => setMenuSearch(event.target.value)}
                        placeholder="SEARCH"
                        aria-label="Search menu features"
                        maxLength={80}
                        autoComplete="off"
                        className="h-11 w-full rounded-xl border-2 border-slate-500 bg-white py-2 pl-3 pr-11 text-sm font-bold uppercase tracking-wide text-slate-950 outline-none placeholder:text-slate-700 focus-visible:ring-2 focus-visible:ring-blue-600 dark:border-slate-400"
                      />
                      <Search
                        className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-900 dark:text-slate-950"
                        strokeWidth={3}
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                  <nav
                    aria-label="Menu destinations"
                    className="grid grid-cols-4 items-start gap-x-2 gap-y-[18px] px-2.5 pb-5 pt-3.5"
                  >
                    <Link
                      to="/ai"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        setMenuSearch("");
                      }}
                      aria-label="ATFUN AI"
                      title="ATFUN AI"
                      className="flex min-h-[108px] min-w-0 flex-col items-center justify-start gap-2 px-0.5 py-0 text-center text-black transition-transform active:scale-[0.96] dark:text-white"
                    >
                      <span className="grid h-[clamp(62px,17vw,94px)] w-[clamp(62px,17vw,94px)] max-h-[94px] max-w-[94px] shrink-0 place-items-center rounded-full border-2 border-blue-700 bg-blue-50 text-blue-700 shadow-[0_5px_15px_rgba(0,0,0,0.28)] dark:border-sky-300 dark:bg-slate-900 dark:text-sky-300">
                        <Bot
                          className="h-[clamp(34px,8vw,48px)] w-[clamp(34px,8vw,48px)]"
                          strokeWidth={2.8}
                        />
                      </span>
                      <span className="flex min-h-[2.4em] w-full items-start justify-center break-words px-px text-center text-[clamp(9px,2.7vw,12px)] font-black uppercase leading-[1.18] tracking-[0.1px] text-slate-950 dark:text-white">
                        ATFUN AI
                      </span>
                    </Link>
                    {visibleMenuEntries.map((item) => (
                      <Link
                        key={item.key}
                        to="/menu/$feature"
                        params={{ feature: item.key }}
                        onClick={() => {
                          setMobileMenuOpen(false);
                          setMenuSearch("");
                        }}
                        aria-label={item.label}
                        title={item.label}
                        className="flex min-h-[108px] min-w-0 flex-col items-center justify-start gap-2 px-0.5 py-0 text-center text-black transition-transform active:scale-[0.96] dark:text-white"
                      >
                        <span
                          className="grid h-[clamp(62px,17vw,94px)] w-[clamp(62px,17vw,94px)] max-h-[94px] max-w-[94px] shrink-0 place-items-center rounded-full border-2 border-blue-700 bg-blue-50 text-blue-700 shadow-[0_5px_15px_rgba(0,0,0,0.28)] dark:border-sky-300 dark:bg-slate-900 dark:text-sky-300"
                          aria-hidden="true"
                        >
                          <item.icon
                            className="h-[clamp(34px,8vw,48px)] w-[clamp(34px,8vw,48px)]"
                            strokeWidth={2.8}
                          />
                        </span>
                        <span className="flex min-h-[2.4em] w-full items-start justify-center break-words px-px text-center text-[clamp(9px,2.7vw,12px)] font-black uppercase leading-[1.18] tracking-[0.1px] text-slate-950 dark:text-white">
                          {item.label}
                        </span>
                      </Link>
                    ))}
                  </nav>
                  {matchingMenuCount === 0 && normalizedMenuQuery && (
                    <p className="px-4 py-5 text-center text-sm text-black/75 dark:text-white/85">
                      No matching features. Try another search.
                    </p>
                  )}
                </div>
              </aside>
            </div>
          )}
        </header>
      )}

      <main
        className={`${isHomePage ? "min-h-[calc(100dvh-140px)] pb-[calc(48px+env(safe-area-inset-bottom)+10px)] pt-[calc(40px+env(safe-area-inset-top))]" : isNewsAlertsPage ? "min-h-[100dvh] pb-[calc(76px+env(safe-area-inset-bottom))] pt-0" : "min-h-[100dvh] pb-0 pt-0"} w-full max-w-none flex-1 px-0 md:min-h-0 md:overflow-visible md:px-0 ${isHomePage ? "md:pb-[calc(48px+env(safe-area-inset-bottom)+10px)] md:pt-[calc(40px+env(safe-area-inset-top))]" : isNewsAlertsPage ? "md:pb-0" : "md:pb-0 md:pt-0"}`}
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

      {isHomePage && !storyOverlayOpen && !mobileMenuOpen && (
        <nav
          aria-label="Main navigation"
          className={`bottom-navigation fixed inset-x-0 bottom-0 z-[1200] min-h-[calc(76px+env(safe-area-inset-bottom))] border-t-[3px] ${isNewsAlertsPage ? "border-blue-800 bg-blue-700 text-white [&_a]:!text-white [&_a:hover]:!text-white" : "border-border bg-white text-black dark:border-black dark:bg-black dark:text-white"}`}
        >
          <div className="mx-auto grid min-h-[48px] w-full max-w-[480px] grid-cols-5 items-stretch">
            <Link to="/feed" className={bottomCls} activeProps={bottomActive} aria-label="Home">
              <Home className="h-[22px] w-[22px]" />
              <span>Home</span>
            </Link>
            <Link to="/reels" className={bottomCls} activeProps={bottomActive} aria-label="Posts">
              <Grid3X3 className="h-[27px] w-[27px]" strokeWidth={3} />
              <span>POSTS</span>
            </Link>
            {!isProfilePage && (
              <Link to="/new" className={bottomCls} activeProps={bottomActive} aria-label="Create">
                <PlusSquare className="h-[27px] w-[27px]" />
                <span>Create</span>
              </Link>
            )}
            <Link to="/chats" className={bottomCls} activeProps={bottomActive} aria-label="Chats">
              <MessageCircle className="h-[27px] w-[27px]" />
              <span>CHATS</span>
            </Link>
            {me && (
              <Link
                to="/u/$username"
                params={{ username: me.username }}
                className={bottomCls}
                activeProps={bottomActive}
                aria-label="Profile"
              >
                <UserAvatar profile={me} size={22} />
                <span>Profile</span>
              </Link>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}
