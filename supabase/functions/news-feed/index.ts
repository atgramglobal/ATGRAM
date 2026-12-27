import { DOMParser, Element } from "https://deno.land/x/deno_dom@v0.1.45/deno-dom-wasm.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

type NewsItem = {
  id: string;
  title: string;
  url: string;
  image: string;
  source: string;
  publishedAt: string;
  summary: string;
};

const feeds = [
  { name: "BBC News", url: "https://feeds.bbci.co.uk/news/world/rss.xml" },
  { name: "BBC Africa", url: "https://feeds.bbci.co.uk/news/world/africa/rss.xml" },
  { name: "The Guardian", url: "https://www.theguardian.com/world/rss" },
  { name: "Al Jazeera", url: "https://www.aljazeera.com/xml/rss/all.xml" },
  { name: "TechCrunch", url: "https://techcrunch.com/feed/" },
];

let cached: { at: number; items: NewsItem[] } | null = null;

function firstText(parent: Element, selectors: string[]): string {
  for (const selector of selectors) {
    const node = parent.querySelector(selector);
    const value = node?.textContent?.trim();
    if (value) return value;
  }
  return "";
}

function firstImage(item: Element): string {
  const candidates = [
    item.querySelector("media\\:thumbnail")?.getAttribute("url"),
    item.querySelector("thumbnail")?.getAttribute("url"),
    item.querySelector("media\\:content")?.getAttribute("url"),
    item.querySelector("content")?.getAttribute("url"),
    item.querySelector("enclosure[type^='image']")?.getAttribute("url"),
  ];
  const description = firstText(item, ["description", "summary", "content\\:encoded"]);
  const embedded = description.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1];
  const url = [...candidates, embedded].find((value) => value && /^https:\/\//i.test(value));
  return url || "";
}

function cleanText(value: string): string {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

async function loadFeed(feed: { name: string; url: string }): Promise<NewsItem[]> {
  try {
    const response = await fetch(feed.url, {
      headers: { "User-Agent": "ATFUN-News/1.0 (+https://atfun.app)" },
      signal: AbortSignal.timeout(9000),
    });
    if (!response.ok) return [];
    const xml = await response.text();
    const document = new DOMParser().parseFromString(xml, "text/xml");
    if (!document) return [];
    if (document.querySelector("parsererror")) return [];
    const entries = Array.from(document.querySelectorAll("item, entry")).filter(
      (node): node is Element => node instanceof Element,
    );
    return entries
      .map((item) => {
        const title = firstText(item, ["title"]);
        const linkNode = item.querySelector("link");
        const url = linkNode?.getAttribute("href") || linkNode?.textContent?.trim() || "";
        const publishedAt =
          firstText(item, ["pubDate", "published", "updated", "dc\\:date"]) ||
          new Date().toISOString();
        const description = cleanText(
          firstText(item, ["description", "summary", "content\\:encoded"]),
        );
        return {
          id: url || title,
          title: cleanText(title),
          url,
          image: firstImage(item),
          source: feed.name,
          publishedAt,
          summary: description.slice(0, 280),
        };
      })
      .filter(
        (item) => item.title && /^https?:\/\//i.test(item.url) && /^https:\/\//i.test(item.image),
      );
  } catch {
    return [];
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "GET") {
    return Response.json({ error: "Method not allowed" }, { status: 405, headers: corsHeaders });
  }

  if (cached && Date.now() - cached.at < 3 * 60 * 1000) {
    return Response.json(
      { items: cached.items, updatedAt: new Date(cached.at).toISOString() },
      { headers: { ...corsHeaders, "Cache-Control": "public, max-age=60" } },
    );
  }

  const results = await Promise.all(feeds.map(loadFeed));
  const unique = new Map<string, NewsItem>();
  for (const item of results.flat()) {
    const key = item.url.split("?")[0];
    if (!unique.has(key)) unique.set(key, item);
  }
  const items = [...unique.values()]
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
    .slice(0, 60);

  cached = { at: Date.now(), items };
  return Response.json(
    { items, updatedAt: new Date(cached.at).toISOString() },
    { headers: { ...corsHeaders, "Cache-Control": "public, max-age=60" } },
  );
});
