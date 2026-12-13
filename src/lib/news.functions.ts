import { createServerFn } from "@tanstack/react-start";

export type PublicNewsItem = {
  id: string;
  title: string;
  url: string;
  image: string;
  source: string;
  publishedAt: string;
  summary: string;
  category: "KENYA & EAST AFRICA" | "AFRICA" | "WORLD" | "SPORTS" | "TECHNOLOGY & BUSINESS";
  verifiedSource: boolean;
};

const feeds = [
  {
    url: "https://feeds.bbci.co.uk/news/world/rss.xml",
    source: "BBC News",
    category: "WORLD" as const,
  },
  {
    url: "https://feeds.bbci.co.uk/news/africa/rss.xml",
    source: "BBC News Africa",
    category: "AFRICA" as const,
  },
  {
    url: "https://feeds.bbci.co.uk/news/world/africa/rss.xml",
    source: "BBC News Africa",
    category: "AFRICA" as const,
  },
  {
    url: "https://www.aljazeera.com/xml/rss/all.xml",
    source: "Al Jazeera",
    category: "WORLD" as const,
  },
  {
    url: "https://www.theguardian.com/world/rss",
    source: "The Guardian",
    category: "WORLD" as const,
  },
  {
    url: "https://www.theeastafrican.co.ke/tea/rss",
    source: "The EastAfrican",
    category: "KENYA & EAST AFRICA" as const,
  },
  {
    url: "https://nation.africa/kenya/rss",
    source: "Nation Africa",
    category: "KENYA & EAST AFRICA" as const,
  },
  {
    url: "https://feeds.bbci.co.uk/sport/rss.xml",
    source: "BBC Sport",
    category: "SPORTS" as const,
  },
  { url: "https://www.skysports.com/rss/12040", source: "Sky Sports", category: "SPORTS" as const },
  {
    url: "https://techcrunch.com/feed/",
    source: "TechCrunch",
    category: "TECHNOLOGY & BUSINESS" as const,
  },
  {
    url: "https://feeds.bbci.co.uk/news/business/rss.xml",
    source: "BBC Business",
    category: "TECHNOLOGY & BUSINESS" as const,
  },
];

const publisherDomains: Record<string, string[]> = {
  "BBC News": ["bbc.co.uk", "bbc.com"],
  "BBC News Africa": ["bbc.co.uk", "bbc.com"],
  "Al Jazeera": ["aljazeera.com"],
  "The Guardian": ["theguardian.com"],
  "The EastAfrican": ["theeastafrican.co.ke"],
  "Nation Africa": ["nation.africa"],
  "BBC Sport": ["bbc.co.uk", "bbc.com"],
  "Sky Sports": ["skysports.com"],
  TechCrunch: ["techcrunch.com"],
  "BBC Business": ["bbc.co.uk", "bbc.com"],
};

function isVerifiedPublisherUrl(url: string, source: string): boolean {
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    return (publisherDomains[source] ?? []).some(
      (domain) => hostname === domain || hostname.endsWith("." + domain),
    );
  } catch {
    return false;
  }
}

let cachedItems: PublicNewsItem[] = [];
let cachedAt = 0;
let inFlight: Promise<PublicNewsItem[]> | null = null;
const CACHE_TTL_MS = 3 * 60 * 1000;

function decodeXml(value: string): string {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tagValue(xml: string, names: string[]): string {
  for (const name of names) {
    const match = xml.match(
      new RegExp(
        "<(?:[\\w.-]+:)?" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)<\\/(?:[\\w.-]+:)?" + name + "\\s*>",
        "i",
      ),
    );
    if (match?.[1]) return match[1];
  }
  return "";
}

function extractImage(xml: string): string {
  const mediaTags = xml.match(/<(?:media:content|media:thumbnail|enclosure|img)\\b[^>]*>/gi) ?? [];
  for (const tag of mediaTags) {
    const value = tag.match(/\\b(?:url|href|src)\\s*=\\s*["']([^"']+)["']/i)?.[1];
    if (value) {
      const image = decodeXml(value);
      if (/^https?:\\/\\//i.test(image)) return image;
    }
  }

  const imageFromContent = tagValue(xml, ["encoded", "description", "summary", "content"]).match(
    /<img\\b[^>]*\\bsrc\\s*=\\s*["']([^"']+)["']/i,
  )?.[1];
  if (imageFromContent) {
    const image = decodeXml(imageFromContent);
    if (/^https?:\\/\\//i.test(image)) return image;
  }

  const channelImage = xml.match(/<image>\\s*<url>([\\s\\S]*?)<\\/url>/i)?.[1];
  if (channelImage) {
    const image = decodeXml(channelImage);
    if (/^https?:\\/\\//i.test(image)) return image;
  }
  return "";
}

async function readFeed(feed: (typeof feeds)[number]): Promise<PublicNewsItem[]> {
  try {
    const response = await fetch(feed.url, {
      headers: {
        "User-Agent": "ATFUN-NewsAggregator/1.0 (+https://atfun.app)",
        Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml",
      },
      signal: AbortSignal.timeout(7000),
    });
    if (!response.ok) return [];
    const xml = await response.text();
    const entries = xml.match(/<(item|entry)(?:\s[^>]*)?>[\s\S]*?<\/\1>/gi) ?? [];
    return entries.slice(0, 25).flatMap((entry) => {
      const title = decodeXml(tagValue(entry, ["title"]));
      const linkTag = entry.match(/<link[^>]*href=["']([^"']+)["'][^>]*\/?\s*>/i)?.[1];
      const linkText = tagValue(entry, ["link"]);
      const url = decodeXml(linkTag || linkText);
      const image = extractImage(entry);
      const published = tagValue(entry, ["pubDate", "published", "updated", "date"]);
      const summary = decodeXml(tagValue(entry, ["description", "summary", "content"])).slice(
        0,
        420,
      );
      if (!title || !url || !/^https?:\/\//i.test(url) || !image) return [];
      const publishedAt =
        published && !Number.isNaN(Date.parse(published))
          ? new Date(published).toISOString()
          : new Date().toISOString();
      const id = encodeURIComponent(url).slice(0, 180);
      return [
        {
          id,
          title,
          url,
          image,
          source: feed.source,
          publishedAt,
          summary,
          category: feed.category,
          verifiedSource: isVerifiedPublisherUrl(url, feed.source),
        },
      ];
    });
  } catch {
    return [];
  }
}

async function aggregateNews(): Promise<PublicNewsItem[]> {
  const results = await Promise.all(feeds.map(readFeed));
  const unique = new Map<string, PublicNewsItem>();
  for (const item of results.flat()) {
    const key = item.url
      .replace(/[?#].*$/, "")
      .replace(/\/$/, "")
      .toLowerCase();
    if (!unique.has(key)) unique.set(key, item);
  }
  return [...unique.values()]
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
    .slice(0, 100);
}

export const getPublicNews = createServerFn({ method: "GET" }).handler(async () => {
  const now = Date.now();
  if (cachedItems.length && now - cachedAt < CACHE_TTL_MS) {
    return {
      items: cachedItems,
      fetchedAt: new Date(cachedAt).toISOString(),
      cached: true,
      stale: false,
      sourcesAvailable: [...new Set(cachedItems.map((item) => item.source))],
    };
  }
  if (!inFlight) {
    inFlight = aggregateNews().finally(() => {
      inFlight = null;
    });
  }
  const items = await inFlight;
  if (items.length) {
    cachedItems = items;
    cachedAt = Date.now();
    return {
      items,
      fetchedAt: new Date(cachedAt).toISOString(),
      cached: false,
      stale: false,
      sourcesAvailable: [...new Set(items.map((item) => item.source))],
    };
  }

  // Keep the last successful feed visible during a temporary upstream outage.
  // The UI can identify it as cached/stale rather than presenting it as fresh.
  if (cachedItems.length) {
    return {
      items: cachedItems,
      fetchedAt: new Date(cachedAt).toISOString(),
      cached: true,
      stale: true,
      sourcesAvailable: [...new Set(cachedItems.map((item) => item.source))],
    };
  }
  return {
    items: [],
    fetchedAt: new Date().toISOString(),
    cached: false,
    stale: false,
    sourcesAvailable: [],
  };
});
