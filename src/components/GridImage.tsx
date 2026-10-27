import { useMediaUrl } from "@/lib/atgram";

export function GridImage({ path }: { path: string }) {
  const { data } = useMediaUrl(path);
  return (
    <div className="aspect-square overflow-hidden rounded-lg bg-muted">
      {data && <img src={data} alt="" loading="lazy" className="h-full w-full object-cover transition-transform hover:scale-105" />}
    </div>
  );
}
