import { createServerFn } from "@tanstack/react-start";

export const NEWS_RETENTION_MS = 50 * 60 * 60 * 1000;

export function filterRecentNewsItems<T extends { publishedAt: string }>(
  items: T[],
  now = Date.now(),
): T[] {
  const cutoff = now - NEWS_RETENTION_MS;
  return items.filter((item) => {
    const publishedAt = Date.parse(item.publishedAt);
    return Number.isFinite(publishedAt) && publishedAt >= cutoff && publishedAt <= now + 5 * 60_000;
  });
}

export type PublicNewsItem = {
  id: string;
  title: string;
  url: string;
  image: string;
  videoUrl?: string;
  source: string;
  publishedAt: string;
  summary: string;
  category:
    | "KENYA & EAST AFRICA"
    | "AFRICA"
    | "WORLD"
    | "SPORTS"
    | "TECHNOLOGY & BUSINESS"
    | "CELEBRITY GOSSIP";
  verifiedSource: boolean;
};

// Country editions use Google News RSS so local publishers from each region
// can appear without relying on a single international newsroom.
const countryEditionFeeds = [
  ["Algeria", "DZ"],
  ["Angola", "AO"],
  ["Argentina", "AR"],
  ["Australia", "AU"],
  ["Austria", "AT"],
  ["Bangladesh", "BD"],
  ["Belgium", "BE"],
  ["Bolivia", "BO"],
  ["Botswana", "BW"],
  ["Brazil", "BR"],
  ["Bulgaria", "BG"],
  ["Cambodia", "KH"],
  ["Cameroon", "CM"],
  ["Canada", "CA"],
  ["Chile", "CL"],
  ["China", "CN"],
  ["Colombia", "CO"],
  ["Costa Rica", "CR"],
  ["Croatia", "HR"],
  ["Czechia", "CZ"],
  ["Denmark", "DK"],
  ["Dominican Republic", "DO"],
  ["Ecuador", "EC"],
  ["Egypt", "EG"],
  ["Ethiopia", "ET"],
  ["Finland", "FI"],
  ["France", "FR"],
  ["Germany", "DE"],
  ["Ghana", "GH"],
  ["Greece", "GR"],
  ["Hong Kong", "HK"],
  ["Hungary", "HU"],
  ["Iceland", "IS"],
  ["India", "IN"],
  ["Indonesia", "ID"],
  ["Ireland", "IE"],
  ["Israel", "IL"],
  ["Italy", "IT"],
  ["Japan", "JP"],
  ["Jordan", "JO"],
  ["Kenya", "KE"],
  ["Malaysia", "MY"],
  ["Mexico", "MX"],
  ["Morocco", "MA"],
  ["Nepal", "NP"],
  ["Netherlands", "NL"],
  ["New Zealand", "NZ"],
  ["Nigeria", "NG"],
  ["Norway", "NO"],
  ["Pakistan", "PK"],
  ["Peru", "PE"],
  ["Philippines", "PH"],
  ["Poland", "PL"],
  ["Portugal", "PT"],
  ["Qatar", "QA"],
  ["Romania", "RO"],
  ["Russia", "RU"],
  ["Rwanda", "RW"],
  ["Saudi Arabia", "SA"],
  ["Senegal", "SN"],
  ["Serbia", "RS"],
  ["Singapore", "SG"],
  ["South Africa", "ZA"],
  ["South Korea", "KR"],
  ["Spain", "ES"],
  ["Sri Lanka", "LK"],
  ["Sweden", "SE"],
  ["Switzerland", "CH"],
  ["Taiwan", "TW"],
  ["Tanzania", "TZ"],
  ["Thailand", "TH"],
  ["Turkey", "TR"],
  ["Uganda", "UG"],
  ["Ukraine", "UA"],
  ["United Arab Emirates", "AE"],
  ["United Kingdom", "GB"],
  ["United States", "US"],
  ["Uruguay", "UY"],
  ["Uzbekistan", "UZ"],
  ["Venezuela", "VE"],
  ["Vietnam", "VN"],
  ["Zambia", "ZM"],
  ["Zimbabwe", "ZW"],
].map(([country, code]) => ({
  url: `https://news.google.com/rss?hl=en&gl=${code}&ceid=${code}:en`,
  source: `Google News — ${country}`,
  category: ([
    "Algeria",
    "Angola",
    "Botswana",
    "Cameroon",
    "Egypt",
    "Ethiopia",
    "Ghana",
    "Kenya",
    "Morocco",
    "Nigeria",
    "Rwanda",
    "Senegal",
    "South Africa",
    "Tanzania",
    "Uganda",
    "Zambia",
    "Zimbabwe",
  ].includes(country ?? "")
    ? "AFRICA"
    : "WORLD") as "AFRICA" | "WORLD",
}));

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
    url: "https://www.kenyanews.go.ke/feed/",
    source: "Kenya News Agency",
    category: "KENYA & EAST AFRICA" as const,
  },
  {
    url: "https://www.kbc.co.ke/feed/",
    source: "KBC",
    category: "KENYA & EAST AFRICA" as const,
  },
  {
    url: "https://www.kenyans.co.ke/feeds/news",
    source: "Kenyans.co.ke",
    category: "KENYA & EAST AFRICA" as const,
  },
  {
    url: "https://www.businessdailyafrica.com/bd/rss",
    source: "Business Daily Africa",
    category: "TECHNOLOGY & BUSINESS" as const,
  },
  {
    url: "https://capitalfm.africa/news/feed/",
    source: "Capital FM",
    category: "KENYA & EAST AFRICA" as const,
  },
  {
    url: "https://nairobiwire.com/feed",
    source: "Nairobi Wire",
    category: "KENYA & EAST AFRICA" as const,
  },
  {
    url: "https://allafrica.com/tools/headlines/rdf/kenya/headlines.rdf",
    source: "AllAfrica",
    category: "AFRICA" as const,
  },
  // The Standard publishes separate official feeds for major coverage desks.
  {
    url: "https://www.standardmedia.co.ke/rss/headlines.php",
    source: "The Standard",
    category: "KENYA & EAST AFRICA" as const,
  },
  {
    url: "https://www.standardmedia.co.ke/rss/kenya.php",
    source: "The Standard",
    category: "KENYA & EAST AFRICA" as const,
  },
  {
    url: "https://www.standardmedia.co.ke/rss/world.php",
    source: "The Standard",
    category: "WORLD" as const,
  },
  {
    url: "https://www.standardmedia.co.ke/rss/politics.php",
    source: "The Standard",
    category: "KENYA & EAST AFRICA" as const,
  },
  {
    url: "https://www.standardmedia.co.ke/rss/sports.php",
    source: "The Standard",
    category: "SPORTS" as const,
  },
  {
    url: "https://www.standardmedia.co.ke/rss/business.php",
    source: "The Standard",
    category: "TECHNOLOGY & BUSINESS" as const,
  },
  {
    url: "https://www.standardmedia.co.ke/rss/agriculture.php",
    source: "The Standard",
    category: "KENYA & EAST AFRICA" as const,
  },
  {
    url: "https://www.standardmedia.co.ke/rss/ktnvideos.php",
    source: "The Standard",
    category: "AFRICA" as const,
  },
  {
    url: "https://africanews.com/feed/rss",
    source: "Africanews",
    category: "AFRICA" as const,
  },
  {
    url: "https://citizen.digital/feed.xml",
    source: "Citizen Digital",
    category: "KENYA & EAST AFRICA" as const,
  },
  {
    url: "https://www.dw.com/en/top-stories/rss",
    source: "DW News",
    category: "WORLD" as const,
  },
  {
    url: "https://www.france24.com/en/africa/rss",
    source: "France 24",
    category: "AFRICA" as const,
  },
  // International publishers covering North America, Europe, Asia and Oceania.
  {
    url: "https://feeds.npr.org/1001/rss.xml",
    source: "NPR",
    category: "WORLD" as const,
  },
  {
    url: "https://rss.nytimes.com/services/xml/rss/nyt/World.xml",
    source: "The New York Times",
    category: "WORLD" as const,
  },
  {
    url: "https://flipboard.com/@associatedpress/international-news-miluvhmaz.rss",
    source: "Associated Press",
    category: "WORLD" as const,
  },
  {
    url: "https://rss.dw.com/xml/rss-en-all",
    source: "DW News",
    category: "WORLD" as const,
  },
  {
    url: "https://www.france24.com/en/rss",
    source: "France 24",
    category: "WORLD" as const,
  },
  {
    url: "https://feeds.skynews.com/feeds/rss/world.xml",
    source: "Sky News",
    category: "WORLD" as const,
  },
  {
    url: "https://www.cbc.ca/webfeed/rss/rss-topstories",
    source: "CBC News",
    category: "WORLD" as const,
  },
  {
    url: "https://www.abc.net.au/news/feed/45910/rss.xml",
    source: "ABC News Australia",
    category: "WORLD" as const,
  },
  {
    url: "https://www.channelnewsasia.com/rssfeeds/8395986",
    source: "CNA",
    category: "WORLD" as const,
  },
  {
    url: "https://feeds.bbci.co.uk/news/world/asia/rss.xml",
    source: "BBC News Asia",
    category: "WORLD" as const,
  },
  {
    url: "https://feeds.bbci.co.uk/news/world/europe/rss.xml",
    source: "BBC News Europe",
    category: "WORLD" as const,
  },
  {
    url: "https://feeds.bbci.co.uk/news/world/us_and_canada/rss.xml",
    source: "BBC News US & Canada",
    category: "WORLD" as const,
  },
  {
    url: "https://news.google.com/rss/search?q=site:reuters.com+when:1d&hl=en-US&gl=US&ceid=US:en",
    source: "Reuters",
    category: "WORLD" as const,
  },
  {
    url: "https://news.google.com/rss/search?q=site:cnn.com+when:1d&hl=en-US&gl=US&ceid=US:en",
    source: "CNN",
    category: "WORLD" as const,
  },
  {
    url: "https://news.google.com/rss/search?q=site:phoenixtv.com+when:1d&hl=en-US&gl=US&ceid=US:en",
    source: "Phoenix",
    category: "WORLD" as const,
  },
  {
    url: "https://news.google.com/rss?hl=en-US&gl=US&ceid=US:en",
    source: "Google News",
    category: "WORLD" as const,
  },
  {
    url: "https://news.google.com/rss/search?q=site:apnews.com+when:1d&hl=en-US&gl=US&ceid=US:en",
    source: "Associated Press",
    category: "WORLD" as const,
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
    url: "https://news.google.com/rss/search?q=celebrity+gossip+OR+celebrity+news&hl=en&gl=US&ceid=US:en",
    source: "Google News — Celebrity Gossip",
    category: "CELEBRITY GOSSIP" as const,
  },
  {
    url: "https://news.google.com/rss/search?q=Kenya+celebrity+gossip+OR+Africa+celebrity+news&hl=en&gl=KE&ceid=KE:en",
    source: "Google News — Africa Celebrity Gossip",
    category: "CELEBRITY GOSSIP" as const,
  },
  {
    url: "https://feeds.bbci.co.uk/news/business/rss.xml",
    source: "BBC Business",
    category: "TECHNOLOGY & BUSINESS" as const,
  },
  ...countryEditionFeeds,
];

const publisherDomains: Record<string, string[]> = {
  "BBC News": ["bbc.co.uk", "bbc.com"],
  "BBC News Africa": ["bbc.co.uk", "bbc.com"],
  "Al Jazeera": ["aljazeera.com"],
  "The Guardian": ["theguardian.com"],
  "The EastAfrican": ["theeastafrican.co.ke"],
  "Nation Africa": ["nation.africa"],
  "Kenya News Agency": ["kenyanews.go.ke"],
  KBC: ["kbc.co.ke"],
  "Kenyans.co.ke": ["kenyans.co.ke"],
  "Business Daily Africa": ["businessdailyafrica.com"],
  "Capital FM": ["capitalfm.africa", "capitalfm.co.ke"],
  "Nairobi Wire": ["nairobiwire.com"],
  AllAfrica: ["allafrica.com"],
  "The Standard": ["standardmedia.co.ke"],
  Africanews: ["africanews.com"],
  "Citizen Digital": ["citizen.digital"],
  "DW News": ["dw.com"],
  "France 24": ["france24.com"],
  NPR: ["npr.org"],
  "The New York Times": ["nytimes.com"],
  "Associated Press": ["apnews.com"],
  "Sky News": ["skynews.com"],
  "CBC News": ["cbc.ca"],
  "ABC News Australia": ["abc.net.au"],
  CNA: ["channelnewsasia.com"],
  "BBC News Asia": ["bbc.co.uk", "bbc.com"],
  "BBC News Europe": ["bbc.co.uk", "bbc.com"],
  "BBC News US & Canada": ["bbc.co.uk", "bbc.com"],
  Reuters: ["reuters.com"],
  CNN: ["cnn.com"],
  Phoenix: ["phoenixtv.com"],
  "Google News": ["news.google.com"],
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
const CACHE_TTL_MS = 60 * 1000;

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

function extractVideo(xml: string): string {
  const tags = xml.match(/<(?:media:content|media:player|enclosure|video|source)\b[^>]*>/gi) ?? [];
  for (const tag of tags) {
    const url = tag.match(/\b(?:url|href|src)\s*=\s*["']([^"']+)["']/i)?.[1];
    const type = tag.match(/\btype\s*=\s*["']([^"']+)["']/i)?.[1] ?? "";
    const medium = tag.match(/\bmedium\s*=\s*["']([^"']+)["']/i)?.[1] ?? "";
    if (!url) continue;
    const decoded = decodeXml(url.trim());
    if (
      (type.toLowerCase().startsWith("video/") ||
        medium.toLowerCase() === "video" ||
        /\.(mp4|webm|m4v|mov|m3u8)(?:[?#].*)?$/i.test(decoded)) &&
      /^https?:\/\//i.test(decoded)
    )
      return decoded;
  }
  const html = tagValue(xml, ["encoded", "description", "summary", "content"]);
  const videoSrc = html.match(/<(?:video|source)\b[^>]*(?:src|href)=["']([^"']+)["']/i)?.[1];
  if (videoSrc) {
    const decoded = decodeXml(videoSrc.trim());
    if (/^https?:\/\//i.test(decoded)) return decoded;
  }
  const iframeSrc = html.match(/<iframe\b[^>]*src=["']([^"']+)["']/i)?.[1];
  if (iframeSrc && /(?:youtube\.com|youtu\.be|vimeo\.com)/i.test(iframeSrc))
    return decodeXml(iframeSrc.trim());
  return "";
}

function isEnglishStory(title: string, summary: string): boolean {
  const text = title + " " + summary;
  return !/[\p{Script=Cyrillic}\p{Script=Arabic}\p{Script=Devanagari}\p{Script=Bengali}\p{Script=Gurmukhi}\p{Script=Gujarati}\p{Script=Oriya}\p{Script=Tamil}\p{Script=Telugu}\p{Script=Kannada}\p{Script=Malayalam}\p{Script=Sinhala}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u.test(
    text,
  );
}

function extractImage(xml: string): string {
  const candidates: Array<{ url: string; score: number }> = [];
  const addCandidate = (rawUrl: string | undefined, width = 0, height = 0, priority = 0) => {
    if (!rawUrl) return;
    const url = decodeXml(rawUrl.trim());
    if (!/^https?:\/\//i.test(url)) return;
    const resolution = Math.max(0, width) * Math.max(0, height);
    candidates.push({ url, score: priority + Math.min(resolution, 12_000_000) / 1000 });
  };

  // Prefer full-size media:content images over thumbnail tags and small previews.
  const mediaTags = xml.match(/<(?:media:content|media:thumbnail|enclosure)\b[^>]*>/gi) ?? [];
  for (const tag of mediaTags) {
    const tagName = tag.match(/^<\s*([\w:.-]+)/)?.[1]?.toLowerCase() ?? "";
    const url = tag.match(/\b(?:url|href)\s*=\s*["']([^"']+)["']/i)?.[1];
    const width = Number(tag.match(/\bwidth\s*=\s*["'](\d+)["']/i)?.[1] ?? 0);
    const height = Number(tag.match(/\bheight\s*=\s*["'](\d+)["']/i)?.[1] ?? 0);
    const isThumbnail = tagName === "media:thumbnail";
    const isImageEnclosure = /type=["']image\//i.test(tag);
    addCandidate(url, width, height, isThumbnail ? 0 : isImageEnclosure ? 20_000 : 10_000);
  }

  // If the feed includes srcset variants, select the largest advertised image.
  const content = tagValue(xml, ["encoded", "description", "summary", "content"]);
  const imageTags = content.match(/<img\b[^>]*>/gi) ?? [];
  for (const tag of imageTags) {
    const src = tag.match(/\bsrc\s*=\s*["']([^"']+)["']/i)?.[1];
    const width = Number(tag.match(/\bwidth\s*=\s*["'](\d+)["']/i)?.[1] ?? 0);
    const height = Number(tag.match(/\bheight\s*=\s*["'](\d+)["']/i)?.[1] ?? 0);
    addCandidate(src, width, height, 5_000);
    const srcset = tag.match(/\bsrcset\s*=\s*["']([^"']+)["']/i)?.[1];
    if (srcset) {
      for (const variant of srcset.split(",")) {
        const match = variant.trim().match(/^(\S+)(?:\s+(\d+)(w|x))?$/i);
        if (!match) continue;
        const descriptor = Number(match[2] ?? 0);
        const scale = match[3]?.toLowerCase() === "x" ? descriptor : 0;
        addCandidate(
          match[1],
          scale ? width * scale : descriptor || width,
          scale
            ? height * scale
            : descriptor && match[3]?.toLowerCase() === "w"
              ? descriptor
              : height,
          6_000,
        );
      }
    }
  }

  const channelImage = xml.match(/<image>\s*<url>([\s\S]*?)<\/url>/i)?.[1];
  addCandidate(channelImage, 0, 0, 1_000);

  candidates.sort((a, b) => b.score - a.score);
  return candidates[0]?.url ?? "";
}
async function findRelatedImage(
  title: string,
  summary: string,
  category: PublicNewsItem["category"],
): Promise<string> {
  try {
    // Wikimedia Commons provides reusable editorial images when a publisher
    // feed has no photograph. Search using the actual story wording.
    const titleTerms = title.toLowerCase().match(/[a-z0-9]{4,}/g) ?? [];
    const query = [title, summary.slice(0, 140)].filter(Boolean).join(" ");
    const endpoint = new URL("https://commons.wikimedia.org/w/api.php");
    endpoint.search = new URLSearchParams({
      action: "query",
      generator: "search",
      gsrsearch: query,
      gsrnamespace: "6",
      gsrlimit: "20",
      prop: "imageinfo",
      iiprop: "url|size|mime",
      iiurlwidth: "1600",
      format: "json",
    }).toString();
    const response = await fetch(endpoint, {
      headers: { "User-Agent": "ATFUN-NewsAggregator/1.0 (news image matching)" },
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) return "";
    const data = (await response.json()) as {
      query?: {
        pages?: Record<
          string,
          {
            title?: string;
            imageinfo?: Array<{
              thumburl?: string;
              url?: string;
              width?: number;
              height?: number;
              mime?: string;
            }>;
          }
        >;
      };
    };
    const words = title.toLowerCase().match(/[a-z0-9]{4,}/g) ?? [];
    const stop = new Set([
      "about",
      "after",
      "against",
      "among",
      "could",
      "first",
      "from",
      "into",
      "more",
      "over",
      "says",
      "that",
      "their",
      "there",
      "these",
      "they",
      "this",
      "were",
      "what",
      "when",
      "which",
      "will",
      "with",
      "world",
    ]);
    const keywords = [...new Set(words.filter((word) => !stop.has(word)))];
    const candidates = Object.values(data.query?.pages ?? [])
      .flatMap((page) => {
        const info = page.imageinfo?.[0];
        if (!info || (info.width ?? 0) < 900 || (info.height ?? 0) < 500) return [];
        if (!/^image\/(jpeg|png|webp)$/i.test(info.mime ?? "")) return [];
        const fileName = (page.title ?? "").toLowerCase();
        const matches = keywords.filter((word) => fileName.includes(word)).length;
        const score = keywords.length ? matches / Math.min(keywords.length, 8) : 0;
        if (score < 0.2) return [];
        return [
          {
            // Use the original full-resolution file, not a resized thumbnail.
            url: info.url || info.thumburl || "",
            score,
            area: (info.width ?? 0) * (info.height ?? 0),
          },
        ];
      })
      .filter((item) => /^https?:\/\//i.test(item.url));
    candidates.sort((a, b) => b.score - a.score || b.area - a.area);
    if (candidates[0]?.url) return candidates[0].url;

    // If the exact story search has no usable result, try a broader image
    // search using the strongest headline terms and its news category.
    const fallbackTerms = titleTerms.slice(0, 4).join(" ");
    endpoint.search = new URLSearchParams({
      action: "query",
      generator: "search",
      gsrsearch: `${fallbackTerms} ${category.toLowerCase()} news`,
      gsrnamespace: "6",
      gsrlimit: "20",
      prop: "imageinfo",
      iiprop: "url|size|mime",
      iiurlwidth: "1600",
      format: "json",
    }).toString();
    const fallbackResponse = await fetch(endpoint, {
      headers: { "User-Agent": "ATFUN-NewsAggregator/1.0 (news image matching)" },
      signal: AbortSignal.timeout(6000),
    });
    if (!fallbackResponse.ok) return "";
    const fallbackData = (await fallbackResponse.json()) as typeof data;
    const fallbackImages = Object.values(fallbackData.query?.pages ?? {})
      .flatMap((page) => {
        const info = page.imageinfo?.[0];
        if (!info || (info.width ?? 0) < 700 || (info.height ?? 0) < 400) return [];
        if (!/^image\/(jpeg|png|webp)$/i.test(info.mime ?? "")) return [];
        return [
          { url: info.url || info.thumburl || "", area: (info.width ?? 0) * (info.height ?? 0) },
        ];
      })
      .filter((candidate) => /^https?:\/\//i.test(candidate.url))
      .sort((a, b) => b.area - a.area);
    return fallbackImages[0]?.url ?? "";
  } catch {
    return "";
  }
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
      const videoUrl = extractVideo(entry);
      const published = tagValue(entry, ["pubDate", "published", "updated", "date"]);
      const summary = decodeXml(tagValue(entry, ["description", "summary", "content"])).slice(
        0,
        420,
      );
      if (!title || !url || !/^https?:\/\//i.test(url) || !isEnglishStory(title, summary))
        return [];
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
          ...(videoUrl ? { videoUrl } : {}),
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
  const collected = results.flat();
  const unique = new Map<string, PublicNewsItem>();
  for (const item of collected) {
    // Keep valid headlines even when a publisher has no usable photo or video.
    // Image availability must never decide whether a news story is published.
    const key = item.url
      .replace(/[?#].*$/, "")
      .replace(/\/$/, "")
      .toLowerCase();
    if (!unique.has(key)) unique.set(key, item);
  }
  const latest = filterRecentNewsItems([...unique.values()])
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
    .slice(0, 100);
  return Promise.all(
    latest.map(async (item) =>
      item.image
        ? item
        : { ...item, image: await findRelatedImage(item.title, item.summary, item.category) },
    ),
  );
}

export const getPublicNews = createServerFn({ method: "GET" }).handler(async () => {
  const now = Date.now();
  cachedItems = filterRecentNewsItems(cachedItems, now);
  const sourcesAvailable = (items: PublicNewsItem[]) => [
    ...new Set(items.map((item) => item.source)),
  ];

  // Serve the last successful headlines immediately, even while refreshing them.
  if (cachedItems.length) {
    const stale = now - cachedAt >= CACHE_TTL_MS;
    if (stale && !inFlight) {
      inFlight = aggregateNews()
        .then((items) => {
          if (items.length) {
            cachedItems = items;
            cachedAt = Date.now();
          }
          return items;
        })
        .catch(() => [])
        .finally(() => {
          inFlight = null;
        });
    }
    return {
      items: cachedItems,
      fetchedAt: new Date(cachedAt).toISOString(),
      cached: true,
      stale,
      sourcesAvailable: sourcesAvailable(cachedItems),
    };
  }

  if (!inFlight) {
    inFlight = aggregateNews()
      .then((items) => {
        if (items.length) {
          cachedItems = items;
          cachedAt = Date.now();
        }
        return items;
      })
      .finally(() => {
        inFlight = null;
      });
  }
  const items = await inFlight;
  return {
    items,
    fetchedAt: new Date(cachedAt || Date.now()).toISOString(),
    cached: false,
    stale: false,
    sourcesAvailable: sourcesAvailable(items),
  };
});
