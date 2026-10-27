import { useMediaUrl, type Profile } from "@/lib/atgram";
import { cn } from "@/lib/utils";

export function UserAvatar({
  profile,
  size = 40,
  ring = false,
}: {
  profile: Pick<Profile, "username" | "avatar_url"> | null | undefined;
  size?: number;
  ring?: boolean;
}) {
  const { data: url } = useMediaUrl(profile?.avatar_url);
  const inner = (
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
  );
  return ring ? <div className={cn("ring-brand inline-block shrink-0")}>{inner}</div> : <div className="shrink-0">{inner}</div>;
}
