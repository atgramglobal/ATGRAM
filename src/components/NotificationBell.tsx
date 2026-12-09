import { Bell } from "lucide-react";
import { useNotifications } from "@/lib/notifications";

export function NotificationBell({ userId }: { userId: string }) {
  const { data } = useNotifications(userId);
  const unread = data?.filter((event) => !event.is_read).length ?? 0;
  return (
    <span className="relative inline-flex h-6 w-6 shrink-0 items-center justify-center">
      <Bell className="h-6 w-6 fill-notification text-notification" />
      {unread > 0 && (
        <span
          aria-label={`${unread} unread notifications`}
          className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-0.5 text-[9px] font-bold text-destructive-foreground"
        >
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </span>
  );
}
