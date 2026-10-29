import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { getPublicShare } from "@/lib/share.functions";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/share/$shareId")({
  loader: async ({ params }) => { const data = await getPublicShare({ data: { id: params.shareId } }); if (!data.share) throw notFound(); return data; },
  head: ({ loaderData }) => ({ meta: [
    { title: loaderData?.share?.title || "Shared content — ATGRAM" },
    { name: "description", content: loaderData?.share?.description || "Public content shared on ATGRAM." },
    { property: "og:title", content: loaderData?.share?.title || "Shared content — ATGRAM" },
    { property: "og:description", content: loaderData?.share?.description || "Public content shared on ATGRAM." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    { property: "og:site_name", content: "ATGRAM" },
    { name: "twitter:title", content: loaderData?.share?.title || "Shared content — ATGRAM" },
    { name: "twitter:description", content: loaderData?.share?.description || "Public content shared on ATGRAM." },
    ...(loaderData?.image ? [{ property: "og:image", content: loaderData.image }, { name: "twitter:image", content: loaderData.image }] : []),
  ] }),
  errorComponent: () => <p role="alert" className="p-8">This shared link couldn’t load.</p>,
  notFoundComponent: () => <p className="p-8">This public link is no longer available.</p>,
  component: SharedPage,
});

function SharedPage() {
  const { share, image } = Route.useLoaderData();
  return <main className="mx-auto max-w-xl space-y-5 px-5 py-10"><img src={image || "/atgram-share.jpg"} width={1200} height={630} alt="ATGRAM multicolor logo on a grey circle" className="w-full" /><h1 className="text-2xl font-extrabold">{share?.title}</h1><p className="whitespace-pre-wrap text-muted-foreground">{share?.description}</p><Button asChild><Link to="/auth">Open ATGRAM</Link></Button></main>;
}