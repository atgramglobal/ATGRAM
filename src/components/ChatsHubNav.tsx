import { Link, useRouterState } from "@tanstack/react-router";
import { MessageCircle, Lock, Users, Radio, Phone } from "lucide-react";

const tabs = [
  { to: "/inbox", label: "Messages", icon: MessageCircle },
  { to: "/groups", label: "Private Groups", icon: Lock },
  { to: "/public-groups", label: "Public Groups", icon: Users },
  { to: "/channels", label: "Public Channels", icon: Radio },
  { to: "/calls", label: "Call", icon: Phone },
] as const;

export function ChatsHubNav() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  return (
    <nav
      aria-label="Chats sections"
      className="grid grid-cols-5 gap-1 overflow-x-auto rounded-2xl border-2 border-ink bg-card p-1"
    >
      {tabs.map(({ to, label, icon: Icon }) => {
        const active =
          pathname === to ||
          (to === "/inbox" && pathname.startsWith("/chat/")) ||
          (to === "/groups" && pathname.startsWith("/group-chat/")) ||
          (to === "/public-groups" && pathname.startsWith("/communities/")) ||
          (to === "/public-groups" && pathname === "/public-groups");
        return (
          <Link
            key={to}
            to={to}
            aria-current={active ? "page" : undefined}
            className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-center text-[10px] font-bold leading-tight transition-colors sm:flex-row sm:text-xs ${active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
          >
            <Icon className="h-4 w-4 shrink-0 sm:h-4 sm:w-4" />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
