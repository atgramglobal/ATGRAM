import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { getPublicShare } from "@/lib/share.functions";
import { Button } from "@/components/ui/button";
import logo from "@/assets/atfun-logo.svg";

export const Route = createFileRoute("/share/$shareId")({
  loader: async ({ params }) => {
    const data = await getPublicShare({ data: { id: params.shareId } });
    if (!data.share) throw notFound();
    return data;
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: loaderData?.share?.title || "Shared content — ATFUN" },
      {
        name: "description",
        content: loaderData?.share?.description || "Public content shared on ATFUN.",
      },
      { property: "og:title", content: loaderData?.share?.title || "Shared content — ATFUN" },
      {
        property: "og:description",
        content: loaderData?.share?.description || "Public content shared on ATFUN.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:site_name", content: "ATFUN" },
      { name: "twitter:title", content: loaderData?.share?.title || "Shared content — ATFUN" },
      {
        name: "twitter:description",
        content: loaderData?.share?.description || "Public content shared on ATFUN.",
      },
      ...(loaderData?.image
        ? [
            { property: "og:image", content: loaderData.image },
            { name: "twitter:image", content: loaderData.image },
          ]
        : []),
    ],
  }),
  errorComponent: () => (
    <p role="alert" className="p-8">
      This shared link couldn’t load.
    </p>
  ),
  notFoundComponent: () => <p className="p-8">This public link is no longer available.</p>,
  component: SharedPage,
});

function SharedPage() {
  const { share, image } = Route.useLoaderData();
  return (
    <main className="mx-auto max-w-xl space-y-5 px-5 py-10">
      <img
        src={image || logo}
        width={1200}
        height={630}
        alt="ATFUN logo"
        className="w-full"
      />
      <h1 className="text-2xl font-extrabold">{share?.title}</h1>
      <p className="whitespace-pre-wrap text-muted-foreground">{share?.description}</p>
      <Button asChild>
        <Link to="/auth">Open ATFUN</Link>
      </Button>
    </main>
  );
}
