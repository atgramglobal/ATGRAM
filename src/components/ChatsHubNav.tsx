import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

export function ChatsHubNav({
  title,
  icon: Icon,
  bottomContent,
}: {
  title: string;
  icon: LucideIcon;
  bottomContent?: ReactNode;
}) {
  return (
    <>
      <header className="fixed inset-x-0 top-0 z-[1300] flex h-[calc(58px+env(safe-area-inset-top))] items-end bg-blue-700 pb-2 text-white shadow-md">
        <div className="relative mx-auto flex h-12 w-full max-w-[720px] items-center justify-center px-3">
          <Link
            to="/chats"
            aria-label="Back to Chats"
            className="absolute left-3 grid size-10 place-items-center rounded-full text-white hover:bg-blue-600"
          >
            <ArrowLeft className="h-7 w-7" strokeWidth={3.2} />
          </Link>
          <div className="flex items-center justify-center gap-2 text-center">
            <Icon className="h-5 w-5 shrink-0" strokeWidth={2.8} />
            <h1 className="m-0 text-center text-base font-black leading-none tracking-wide text-white">
              {title}
            </h1>
          </div>
        </div>
      </header>
      <div aria-hidden="true" className="h-[calc(58px+env(safe-area-inset-top))]" />
      <footer className="fixed inset-x-0 bottom-0 z-[1300] min-h-[calc(76px+env(safe-area-inset-bottom))] bg-blue-700 px-3 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))]">
        <div className="mx-auto w-full max-w-[720px]">{bottomContent}</div>
      </footer>
    </>
  );
}
