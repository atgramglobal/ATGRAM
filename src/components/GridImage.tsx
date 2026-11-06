import { useMediaUrl } from "@/lib/atgram";
import { TextPost } from "./TextPost";

export function GridImage({ path, text, background }: { path: string; text?: string | null; background?: string | null | undefined }) {
  const { data } = useMediaUrl(path);
  if (!path) return <TextPost text={text ?? ""} background={background} compact />;
  return (
    <div className="aspect-square overflow-hidden rounded-lg bg-muted">
      {data && <img src={data} alt="" loading="lazy" className="h-full w-full object-cover transition-transform hover:scale-105" />}
    </div>
  );
}
