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
} from "lucide-react";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useIsStaff, useMe, useMyRestriction } from "@/lib/atfun";
import { UserAvatar } from "./UserAvatar";
import { useSyncedTheme } from "./ThemeToggle";
import { NotificationBell } from "./NotificationBell";

const bottomCls =
  "flex min-w-0 min-h-[44px] flex-col items-center justify-center gap-px px-px py-0.5 text-center text-[9px] font-extrabold leading-none text-black transition-colors hover:text-black dark:text-white dark:hover:text-white";
const bottomActive = { className: `${bottomCls} bg-black/10 dark:bg-white/25` };

const menuItems = [
  {
    key: "advertise",
    label: "ATFUN ADVERTISEMENTS",
    icon: "📣",
    search: "advertising ads paid campaigns promotions sponsored posts reels",
    gradient: "linear-gradient(135deg,#7f1d1d,#dc2626 52%,#f97316)",
  },
  {
    key: "education",
    label: "ATFUN EDUCATION",
    icon: "🎓",
    search: "education school learning courses lessons students",
    gradient: "linear-gradient(135deg,#123c69,#2563a6 55%,#38bdf8)",
  },
  {
    key: "office",
    label: "ATFUN OFFICE",
    icon: "🏢",
    search: "documents productivity office",
    gradient: "linear-gradient(135deg,#334155,#64748b 55%,#94a3b8)",
  },
  {
    key: "shopping",
    label: "ATFUN SHOPPING",
    icon: "🛍️",
    search: "marketplace buy sell products sellers global orders",
    gradient: "linear-gradient(135deg,#713b12,#a85a18 48%,#d99a35)",
  },
  {
    key: "bible",
    label: "BIBLE",
    icon: "✝️",
    search: "bible scripture",
    gradient: "linear-gradient(135deg,#4c1d95,#7c3aed 55%,#c4b5fd)",
  },
  {
    key: "communities",
    label: "COMMUNITIES & EVENTS",
    icon: "👥",
    search: "communities groups events gatherings",
    gradient: "linear-gradient(135deg,#164e63,#0891b2 55%,#67e8f9)",
  },
  {
    key: "constitution",
    label: "CONSTITUTION",
    icon: "⚖️",
    search: "constitution law rights",
    gradient: "linear-gradient(135deg,#292524,#78716c 55%,#d6d3d1)",
  },
  {
    key: "support",
    label: "CUSTOMER SUPPORT & HELP CENTER",
    icon: "🛟",
    search: "customer support help center assistance tickets",
    gradient: "linear-gradient(135deg,#075985,#0284c7 55%,#7dd3fc)",
  },
  {
    key: "dictionary",
    label: "DICTIONARY",
    icon: "📘",
    search: "dictionary definitions words",
    gradient: "linear-gradient(135deg,#1e3a8a,#2563eb 55%,#93c5fd)",
  },
  {
    key: "founder",
    label: "FOUNDER COMMAND CENTER",
    icon: "🛡️",
    search: "founder command center private founder accounts",
    gradient: "linear-gradient(135deg,#111827,#374151 55%,#a78bfa)",
  },
  {
    key: "language",
    label: "LANGUAGE & TRANSLATION",
    icon: "🌐",
    search: "language translation translate",
    gradient: "linear-gradient(135deg,#164e63,#0e7490 55%,#2dd4bf)",
  },
  {
    key: "radio",
    label: "LIVE RADIO",
    icon: "📻",
    search: "live radio audio stations",
    gradient: "linear-gradient(135deg,#581c87,#9333ea 55%,#e879f9)",
  },
  {
    key: "tv",
    label: "LIVE TV",
    icon: "📺",
    search: "live tv television",
    gradient: "linear-gradient(135deg,#312e81,#4f46e5 55%,#a5b4fc)",
  },
  {
    key: "music",
    label: "MUSIC",
    icon: "🎵",
    search: "music songs artists",
    gradient: "linear-gradient(135deg,#831843,#db2777 55%,#f9a8d4)",
  },
  {
    key: "news",
    label: "NEWS UPDATES",
    icon: "📰",
    search: "news updates headlines",
    gradient: "linear-gradient(135deg,#7c2d12,#ea580c 55%,#fdba74)",
  },
  {
    key: "quran",
    label: "QUARAN",
    icon: "📖",
    search: "quran quaran koran surah ayah",
    gradient: "linear-gradient(135deg,#064e3b,#047857 55%,#a3e635)",
  },
  {
    key: "verified",
    label: "VERIFIED BADGE",
    icon: "☑️",
    search: "verified badge verification",
    gradient: "linear-gradient(135deg,#713f12,#ca8a04 55%,#fde047)",
  },
  {
    key: "world-data",
    label: "WORLD DATA & STATISTICS",
    icon: "📊",
    search: "world data statistics economy population indicators",
    gradient: "linear-gradient(135deg,#14532d,#15803d 55%,#facc15)",
  },
] as const;

const menuTools = [
  {
    key: "at-games",
    icon: "🎮",
    label: "AT Games",
    search: "casual games arcade tic tac toe memory match number challenge",
  },
  {
    key: "at-dj",
    icon: "🎧",
    label: "AT DJ",
    search: "two deck audio mixer crossfader local music practice tracks",
  },
  {
    key: "atfun-live",
    icon: "🔴",
    label: "ATFUN Live",
    search: "live streaming broadcast camera microphone creator video sessions recording",
  },
  {
    key: "service-center",
    icon: "🧰",
    label: "Service Center",
    search: "service provider directory contacts repairs health transport local services",
  },
  {
    key: "weather",
    icon: "🌦️",
    label: "Weather Forecast",
    search: "weather forecast temperature rain wind worldwide locations",
  },
  {
    key: "offline",
    icon: "📥",
    label: "ATFUN Offline Center",
    search: "offline no internet saved local downloads connection",
  },
  {
    key: "language",
    icon: "🌍",
    label: "Language & Translation Center",
    search: "language translation multilingual words",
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
  const isReels = pathname === "/reels";
  const isAi = pathname === "/ai" || pathname.startsWith("/ai/");
  const visibleMenuItems = menuItems.filter((item) => item.key !== "founder" || isStaff === true);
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
  const matchingMenuCount =
    visibleMenuItems.filter((item) => matchesMenuSearch(item.label, item.search)).length +
    visibleMenuTools.length;

  return (
    <div className="min-h-screen md:flex">
      {!isHomePage && !isReels && !storyOverlayOpen && (
        <button
          type="button"
          onClick={() => void navigate({ to: "/feed" })}
          aria-label="Close page and return to Home"
          title="Close page"
          className="fixed right-3 top-[calc(env(safe-area-inset-top)+10px)] z-[1200] grid h-10 w-10 place-items-center rounded-full border border-white/25 bg-black/75 text-white shadow-lg backdrop-blur-sm transition hover:bg-black"
        >
          <X className="h-7 w-7" strokeWidth={3} />
        </button>
      )}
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
            <div className="ml-auto flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => setMobileMenuOpen((open) => !open)}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-black hover:bg-black/10 dark:text-white dark:hover:bg-white/10"
                aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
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
                className="absolute inset-0 flex h-full w-full flex-col overflow-hidden bg-[#b91c1c] pt-[env(safe-area-inset-top)] text-white"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="flex min-h-[58px] shrink-0 items-center justify-between bg-[#15803d] px-4 py-3 text-[22px] font-extrabold text-white">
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
                    <label
                      htmlFor="atfun-menu-search"
                      className="mb-2 block text-sm font-bold text-white"
                    >
                      Find a feature
                    </label>
                    <input
                      id="atfun-menu-search"
                      type="search"
                      value={menuSearch}
                      onChange={(event) => setMenuSearch(event.target.value)}
                      placeholder="Search any feature… (e.g. translate, words)"
                      maxLength={80}
                      autoComplete="off"
                      className="h-11 w-full rounded-xl border border-white/40 bg-white px-3 text-sm text-[#172033] outline-none placeholder:text-slate-500 focus-visible:ring-2 focus-visible:ring-white"
                    />
                    <p className="mt-1.5 text-xs text-white/85" role="status" aria-live="polite">
                      {normalizedMenuQuery
                        ? `${matchingMenuCount} matching features and tools`
                        : `${visibleMenuItems.length} menu features · ${menuTools.length} app tools`}
                    </p>
                  </div>
                  <nav
                    aria-label="Menu destinations"
                    className="grid grid-cols-4 items-start gap-x-2 gap-y-[18px] px-2.5 pb-5 pt-3.5"
                  >
                    {visibleMenuItems
                      .filter((item) => matchesMenuSearch(item.label, item.search))
                      .map((item) => (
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
                          className="flex min-h-[108px] min-w-0 flex-col items-center justify-start gap-2 px-0.5 py-0 text-center text-white transition-transform active:scale-[0.96]"
                        >
                          <span
                            className="grid h-[clamp(62px,17vw,94px)] w-[clamp(62px,17vw,94px)] max-h-[94px] max-w-[94px] shrink-0 place-items-center rounded-full border-2 border-white/70 text-[clamp(29px,7vw,46px)] shadow-[0_5px_15px_rgba(0,0,0,0.28),inset_0_2px_5px_rgba(255,255,255,0.28)]"
                            style={{
                              background:
                                "linear-gradient(145deg,rgba(255,255,255,.30),rgba(255,255,255,.09))",
                            }}
                            aria-hidden="true"
                          >
                            {item.icon}
                          </span>
                          <span className="flex min-h-[2.4em] w-full items-start justify-center break-words px-px text-center text-[clamp(9px,2.7vw,12px)] font-extrabold uppercase leading-[1.18] tracking-[0.1px] text-white [text-shadow:0_1px_3px_rgba(0,0,0,0.8)]">
                            {item.label}
                          </span>
                        </Link>
                      ))}
                  </nav>
                  {matchingMenuCount === 0 && normalizedMenuQuery && (
                    <p className="px-4 py-5 text-center text-sm text-white/85">
                      No matching features. Try another search.
                    </p>
                  )}
                  {visibleMenuTools.length > 0 && (
                    <section id="atfun-more-tools" className="px-3 pb-5 pt-2">
                      <h3 className="mb-2 text-base font-bold text-white">More app tools</h3>
                      {visibleMenuTools.map((item) => (
                        <Link
                          key={item.key}
                          to="/menu/$feature"
                          params={{ feature: item.key }}
                          onClick={() => {
                            setMobileMenuOpen(false);
                            setMenuSearch("");
                          }}
                          className="mb-2 flex min-h-[54px] w-full items-center gap-3 rounded-xl border border-white/30 bg-white/95 px-3 py-2 text-left font-bold leading-tight text-[#172033] shadow-sm"
                        >
                          <span
                            className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-[10px] bg-black/10 text-[19px]"
                            aria-hidden="true"
                          >
                            {item.icon}
                          </span>
                          <span>{item.label}</span>
                        </Link>
                      ))}
                    </section>
                  )}
                </div>
              </aside>
            </div>
          )}
        </header>
      )}

      <main
        className={`${isHomePage ? "min-h-[calc(100dvh-140px)] pb-[calc(48px+env(safe-area-inset-bottom)+10px)] pt-[calc(40px+env(safe-area-inset-top))]" : "min-h-[100dvh] pb-0 pt-0"} w-full max-w-none flex-1 px-0 md:min-h-0 md:overflow-visible md:px-0 ${isHomePage ? "md:pb-[calc(48px+env(safe-area-inset-bottom)+10px)] md:pt-[calc(40px+env(safe-area-inset-top))]" : "md:pb-0 md:pt-0"}`}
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

      {isHomePage && !storyOverlayOpen && (
        <nav
          aria-label="Main navigation"
          className="bottom-navigation fixed inset-x-0 bottom-0 z-[1000] min-h-[calc(76px+env(safe-area-inset-bottom))] border-t-[3px] border-border bg-white text-black dark:border-black dark:bg-black dark:text-white"
        >
          <div className="mx-auto grid min-h-[48px] w-full max-w-[480px] grid-cols-7 items-stretch">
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
            {!isProfilePage && (
              <Link
                to="/notifications"
                className={bottomCls}
                activeProps={bottomActive}
                aria-label="Notifications"
              >
                <NotificationBell userId={userId} />
                <span>Notifications</span>
              </Link>
            )}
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
