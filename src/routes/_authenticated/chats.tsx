import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  LockKeyhole,
  MessageCircle,
  Radio,
  UsersRound,
  Phone,
  Video,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/chats")({
  head: () => ({
    meta: [
      { title: "Chats — ATFUN" },
      { name: "description", content: "Messages, groups, channels and calls on ATFUN." },
    ],
  }),
  component: ChatsHome,
});

const chatOptions = [
  {
    label: "AUDIO CALLS",
    to: "/calls" as const,
    icon: Phone,
    description: "Start or manage voice calls.",
  },
  {
    label: "MESSAGES",
    to: "/inbox" as const,
    icon: MessageCircle,
    description: "Your private conversations.",
  },
  {
    label: "PRIVATE GROUPS",
    to: "/groups" as const,
    icon: LockKeyhole,
    description: "Group conversations with invited members.",
  },
  {
    label: "PUBLIC CHANNELS",
    to: "/channels" as const,
    icon: Radio,
    description: "Follow public broadcasts and updates.",
  },
  {
    label: "PUBLIC GROUPS",
    to: "/public-groups" as const,
    icon: UsersRound,
    description: "Discover and join public communities.",
  },
  {
    label: "VIDEO CALLS",
    to: "/calls" as const,
    icon: Video,
    description: "Video calling on ATFUN.",
  },
];

function ChatsHome() {
  const navigate = useNavigate();
  return (
    <section className="relative min-h-[100dvh] bg-white pb-[calc(64px+env(safe-area-inset-bottom))] pt-[calc(58px+env(safe-area-inset-top))] text-black dark:bg-black dark:text-white">
      <header className="fixed inset-x-0 top-0 z-[1200] flex h-[calc(58px+env(safe-area-inset-top))] items-end bg-blue-700 pb-2 text-white shadow-md">
        <div className="relative mx-auto flex h-12 w-full max-w-[720px] items-center justify-center px-3">
          <button
            type="button"
            onClick={() => navigate({ to: "/feed" })}
            aria-label="Back"
            className="absolute left-3 grid size-10 place-items-center rounded-full text-white hover:bg-blue-600"
          >
            <ArrowLeft className="h-7 w-7" strokeWidth={3.2} />
          </button>
          <h1 className="m-0 text-center text-lg font-black leading-none tracking-normal">CHATS</h1>
        </div>
      </header>
      <nav
        aria-label="Chat options"
        className="mx-auto grid w-full max-w-[720px] grid-cols-2 gap-3 px-3 py-4 sm:grid-cols-3 sm:gap-4"
      >
        {chatOptions.map(({ label, to, icon: Icon, description }) => (
          <Link
            key={label}
            to={to}
            className="flex min-h-[150px] flex-col items-center justify-center gap-3 rounded-xl border-2 border-blue-700 bg-white p-3 text-center text-slate-950 shadow-sm transition-transform active:scale-[0.98] hover:bg-blue-50 dark:border-blue-500 dark:bg-slate-950 dark:text-white dark:hover:bg-slate-900"
          >
            <span className="grid size-16 place-items-center rounded-full border-2 border-blue-700 bg-blue-50 text-blue-700 dark:border-blue-400 dark:bg-slate-900 dark:text-blue-300">
              <Icon className="h-8 w-8" strokeWidth={2.5} />
            </span>
            <span className="text-sm font-black leading-tight">{label}</span>
            <span className="text-xs leading-snug text-slate-600 dark:text-slate-400">
              {description}
            </span>
          </Link>
        ))}
      </nav>
      <div
        aria-hidden="true"
        className="fixed inset-x-0 bottom-0 z-[1200] h-[calc(64px+env(safe-area-inset-bottom))] bg-blue-700 pb-[env(safe-area-inset-bottom)]"
      />
    </section>
  );
}
