import { useMediaUrl, type Profile } from "@/lib/atfun";
import { useOnlineStatus } from "@/lib/presence";
import { cn } from "@/lib/utils";

export function UserAvatar({
  profile,
  size = 40,
  ring = false,
  showOnline = false,
}: {
  profile: Pick<Profile, "id" | "username" | "avatar_url"> | null | undefined;
  size?: number;
  ring?: boolean;
  showOnline?: boolean;
}) {
  const { data: url } = useMediaUrl(profile?.avatar_url);
  const { data: online } = useOnlineStatus(showOnline ? profile?.id : undefined);
  const dot = Math.max(10, Math.round(size * 0.28));
  const inner = (
    <div className="relative inline-block">
      <div
        className="flex items-center justify-center overflow-hidden rounded-full border-2 border-card bg-accent font-display font-bold text-accent-foreground"
        style={{ width: size, height: size, fontSize: size * 0.4 }}
      >
        {url ? (
          <img src={url} alt={profile?.username} className="h-full w-full object-cover" />
        ) : (
          (profile?.username?.[0] ?? "?").toUpperCase()
        )}
      </div>
      {showOnline && online && (
        <span
          aria-label="Online now"
          className="absolute bottom-0 right-0 rounded-full border-2 border-card bg-online"
          style={{ width: dot, height: dot }}
        />
      )}
    </div>
  );
  return ring ? (
    <div className={cn("ring-brand inline-block shrink-0")}>{inner}</div>
  ) : (
    <div className="shrink-0">{inner}</div>
  );
}
