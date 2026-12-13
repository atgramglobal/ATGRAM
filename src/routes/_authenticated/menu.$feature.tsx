import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, FilePlus2, Search, Upload, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { MusicUploadStudio } from "@/components/MusicUploadStudio";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/menu/$feature")({
  head: ({ params }) => {
    const feature = features[params.feature];
    const title = feature ? `${feature.title} — ATFUN` : "ATFUN Menu — ATFUN";
    const description =
      feature?.description ?? "Explore tools and services available across ATFUN.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  component: MenuFeature,
});

type PromotionDraft = {
  title: string;
  kind: string;
  desc: string;
  contact: string;
  createdAt: number;
};

type CampaignPlan = {
  title: string;
  kind: string;
  draftCreatedAt: number;
  budget: number;
  days: number;
  objective: string;
  audience: string;
  status: "Planned" | "Paused";
  createdAt: number;
};

const features: Record<
  string,
  { title: string; description: string; destination?: "/communities" | "/admin"; action?: string }
> = {
  advertise: {
    title: "ATFUN ADVERTISEMENTS",
    description: "Advertising campaigns, promotions and sponsored content tools.",
  },
  office: { title: "ATFUN OFFICE", description: "Productivity tools and document workspaces." },
  shopping: {
    title: "ATFUN SHOPPING",
    description: "Shopping, products, sellers and marketplace services.",
  },
  articles: {
    title: "ARTICLES",
    description: "Browse reference and reading resources alphabetically.",
  },
  bible: { title: "BIBLE", description: "Bible reading and scripture study." },
  events: {
    title: "EVENTS & TICKETS",
    description: "Discover events, organise activities and manage your calendar.",
  },
  communities: {
    title: "COMMUNITIES & EVENTS",
    description: "Discover and take part in ATFUN communities and events.",
    destination: "/communities",
    action: "Open Communities",
  },
  constitution: {
    title: "CONSTITUTION",
    description: "Read the ATFUN constitution and platform governance information.",
  },
  support: {
    title: "CUSTOMER SUPPORT & HELP CENTER",
    description: "Help, support guidance and customer service requests.",
  },
  dictionary: { title: "DICTIONARY", description: "Look up words, definitions and meanings." },
  founder: {
    title: "FOUNDER COMMAND CENTER",
    description: "Restricted founder administration and platform operations.",
    destination: "/admin",
    action: "Open Founder Command Center",
  },
  language: {
    title: "LANGUAGE & TRANSLATION",
    description: "Language tools and translation services.",
  },
  radio: { title: "LIVE RADIO", description: "Live radio stations and audio broadcasts." },
  tv: { title: "LIVE TV", description: "Television channels and live broadcasts." },
  music: { title: "MUSIC", description: "Music discovery and listening tools." },
  news: { title: "NEWS UPDATES", description: "News headlines and updates." },
  quran: { title: "QUARAN", description: "Quran reading and study resources." },
  verified: {
    title: "VERIFIED BADGE",
    description: "Information about profile and account verification.",
  },
  "world-data": {
    title: "WORLD DATA & STATISTICS",
    description: "World information, population and economic statistics.",
  },
  weather: {
    title: "WEATHER FORECAST",
    description: "Current conditions and worldwide weather forecasts.",
  },
  "service-center": {
    title: "SERVICE CENTER",
    description: "Organise service-provider contacts and local service information.",
  },
  "atfun-live": {
    title: "ATFUN LIVE",
    description: "Prepare live sessions and record video locally.",
  },
  offline: {
    title: "ATFUN Offline Center",
    description:
      "Understand which ATFUN features need an internet connection and how to prepare for offline use.",
  },
  "at-dj": {
    title: "AT DJ",
    description:
      "Mix audio on two decks with independent controls, crossfade and saved mix setups.",
  },
  "at-games": {
    title: "AT GAMES",
    description: "Play casual games, practise your skills and keep personal scores on this device.",
  },
};

type ShopProduct = {
  id: string;
  name: string;
  category: string;
  desc: string;
  priceValue: number;
  currency: string;
  emoji: string;
  image?: string;
  sellerId: string;
  sellerName: string;
  status: "active" | "deleted";
  demo?: boolean;
};
type ShopOrder = {
  id: string;
  createdAt: number;
  total: number;
  currency: string;
  items: { name: string; quantity: number; priceValue: number; currency: string }[];
  note: string;
};
type ShopState = {
  saved: string[];
  cart: Record<string, number>;
  products: ShopProduct[];
  orders: ShopOrder[];
  seller: { name: string; contact: string; country: string };
};
const shopSamples: ShopProduct[] = [
  {
    id: "notebook",
    name: "School notebook set",
    category: "School supplies",
    desc: "Stationery for school planning",
    priceValue: 250,
    currency: "KES",
    emoji: "📒",
    sellerId: "sample",
    sellerName: "ATFUN sample shop",
    status: "active",
    demo: true,
  },
  {
    id: "pens",
    name: "Pens and pencils pack",
    category: "School supplies",
    desc: "Everyday writing supplies",
    priceValue: 180,
    currency: "KES",
    emoji: "✏️",
    sellerId: "sample",
    sellerName: "ATFUN sample shop",
    status: "active",
    demo: true,
  },
  {
    id: "artkit",
    name: "Beginner art kit",
    category: "Arts & crafts",
    desc: "Creative materials for drawing and projects",
    priceValue: 650,
    currency: "KES",
    emoji: "🎨",
    sellerId: "sample",
    sellerName: "ATFUN sample shop",
    status: "active",
    demo: true,
  },
  {
    id: "book",
    name: "Learning and reference book",
    category: "Books",
    desc: "A general learning resource example",
    priceValue: 500,
    currency: "KES",
    emoji: "📚",
    sellerId: "sample",
    sellerName: "ATFUN sample shop",
    status: "active",
    demo: true,
  },
  {
    id: "headphones",
    name: "Wired study headphones",
    category: "Electronics accessories",
    desc: "An example accessory for focused listening",
    priceValue: 900,
    currency: "KES",
    emoji: "🎧",
    sellerId: "sample",
    sellerName: "ATFUN sample shop",
    status: "active",
    demo: true,
  },
  {
    id: "bottle",
    name: "Reusable water bottle",
    category: "Everyday essentials",
    desc: "A reusable everyday item",
    priceValue: 400,
    currency: "KES",
    emoji: "🧴",
    sellerId: "sample",
    sellerName: "ATFUN sample shop",
    status: "active",
    demo: true,
  },
];
const emptyShopState: ShopState = {
  saved: [],
  cart: {},
  products: [],
  orders: [],
  seller: { name: "", contact: "", country: "" },
};
const shopCategories = [
  "All",
  "School supplies",
  "Arts & crafts",
  "Books",
  "Electronics accessories",
  "Everyday essentials",
  "Fashion",
  "Home",
  "Beauty",
  "Other",
];
function ShoppingCenter() {
  const { userId } = Route.useRouteContext();
  const storageKey = `atfun_market_${userId}`;
  const [state, setState] = useState<ShopState>(emptyShopState);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState("browse");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [sellerName, setSellerName] = useState("");
  const [sellerContact, setSellerContact] = useState("");
  const [sellerCountry, setSellerCountry] = useState("");
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [productCategory, setProductCategory] = useState("School supplies");
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState("KES");
  const [imageUrl, setImageUrl] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [deliveryPhone, setDeliveryPhone] = useState("");
  useEffect(() => {
    try {
      const parsed = JSON.parse(
        window.localStorage.getItem(storageKey) || "{}",
      ) as Partial<ShopState>;
      const next: ShopState = {
        ...emptyShopState,
        ...parsed,
        saved: Array.isArray(parsed.saved) ? parsed.saved : [],
        cart: parsed.cart && typeof parsed.cart === "object" ? parsed.cart : {},
        products: Array.isArray(parsed.products) ? parsed.products : [],
        orders: Array.isArray(parsed.orders) ? parsed.orders : [],
        seller: { ...emptyShopState.seller, ...parsed.seller },
      };
      setState(next);
      setSellerName(next.seller.name);
      setSellerContact(next.seller.contact);
      setSellerCountry(next.seller.country);
    } catch {
      toast.error("Saved shopping data could not be read.");
    } finally {
      setLoaded(true);
    }
  }, [storageKey]);
  function persist(next: ShopState) {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
      setState(next);
      return true;
    } catch {
      toast.error("Could not save shopping data. Export or remove old data before continuing.");
      return false;
    }
  }
  const catalog = [...shopSamples, ...state.products.filter((p) => p.status !== "deleted")];
  const filtered = catalog.filter(
    (p) =>
      (category === "All" || p.category === category) &&
      (!query.trim() ||
        [p.name, p.desc, p.category, p.sellerName]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase())),
  );
  const cartRows = Object.entries(state.cart)
    .map(([id, quantity]) => ({
      product: catalog.find((p) => p.id === id),
      quantity: Number(quantity),
    }))
    .filter((x): x is { product: ShopProduct; quantity: number } => !!x.product && x.quantity > 0);
  const cartTotal = cartRows.reduce((sum, x) => sum + x.product.priceValue * x.quantity, 0);
  function addToCart(id: string, delta = 1) {
    const product = catalog.find((p) => p.id === id);
    if (!product) return;
    const nextQty = Math.max(0, Math.min(99, (state.cart[id] || 0) + delta));
    const cart = { ...state.cart };
    if (nextQty === 0) delete cart[id];
    else cart[id] = nextQty;
    persist({ ...state, cart });
  }
  function saveProduct(id: string) {
    const saved = state.saved.includes(id)
      ? state.saved.filter((x) => x !== id)
      : [...state.saved, id];
    persist({ ...state, saved });
  }
  function saveSeller() {
    const seller = {
      name: sellerName.trim().slice(0, 70),
      contact: sellerContact.trim().slice(0, 100),
      country: sellerCountry.trim().slice(0, 60),
    };
    if (!seller.name) {
      toast.error("Enter your shop or business name.");
      return;
    }
    if (persist({ ...state, seller })) toast.success("Seller profile saved on this device.");
  }
  function saveProductListing() {
    const amount = Number(price);
    if (!name.trim()) {
      toast.error("Enter a product name.");
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0 || amount > 999999999) {
      toast.error("Enter a valid product price.");
      return;
    }
    const image = imageUrl.trim();
    if (image) {
      try {
        const u = new URL(image);
        if (u.protocol !== "https:") {
          toast.error("Product image links must use HTTPS.");
          return;
        }
      } catch {
        toast.error("Enter a valid HTTPS image URL.");
        return;
      }
    }
    const existing = editingId ? state.products.find((p) => p.id === editingId) : undefined;
    const product: ShopProduct = {
      id: existing?.id || crypto.randomUUID(),
      name: name.trim().slice(0, 90),
      category: productCategory,
      desc: desc.trim().slice(0, 1200),
      priceValue: amount,
      currency,
      emoji: "📦",
      ...(image ? { image } : {}),
      sellerId: String(userId),
      sellerName: state.seller.name || "My shop",
      status: "active",
    };
    const products = existing
      ? state.products.map((p) => (p.id === existing.id ? product : p))
      : [product, ...state.products];
    if (persist({ ...state, products })) {
      setName("");
      setDesc("");
      setPrice("");
      setImageUrl("");
      setEditingId(null);
      toast.success(
        existing ? "Product updated locally." : "Product added to your local catalogue.",
      );
    }
  }
  function editProduct(p: ShopProduct) {
    setEditingId(p.id);
    setName(p.name);
    setDesc(p.desc);
    setPrice(String(p.priceValue));
    setProductCategory(p.category);
    setCurrency(p.currency);
    setImageUrl(p.image || "");
    setTab("sell");
  }
  function checkout() {
    if (!cartRows.length) {
      toast.error("Your basket is empty.");
      return;
    }
    if (!deliveryAddress.trim() || !deliveryPhone.trim()) {
      toast.error("Enter a delivery address and contact phone for this local test order.");
      return;
    }
    const currencies = [...new Set(cartRows.map((x) => x.product.currency))];
    if (currencies.length !== 1) {
      toast.error("Your basket has multiple currencies. Place separate orders for each currency.");
      return;
    }
    const orderCurrency = currencies[0];
    if (!orderCurrency) {
      toast.error("Choose a currency before placing this order.");
      return;
    }
    const order: ShopOrder = {
      id: crypto.randomUUID().slice(0, 8).toUpperCase(),
      createdAt: Date.now(),
      total: cartTotal,
      currency: orderCurrency,
      items: cartRows.map((x) => ({
        name: x.product.name,
        quantity: x.quantity,
        priceValue: x.product.priceValue,
        currency: x.product.currency,
      })),
      note: "Saved locally only. No payment was taken, no seller was notified and no delivery was arranged.",
    };
    if (persist({ ...state, orders: [order, ...state.orders], cart: {} })) {
      setDeliveryAddress("");
      setDeliveryPhone("");
      setTab("orders");
      toast.success("Demo order saved on this device.");
    }
  }
  const field = "w-full rounded-xl border border-border bg-background px-3 py-3 text-sm";
  if (!loaded) return <section className="p-4">Loading ATFUN Shopping…</section>;
  return (
    <section className="mx-auto w-full max-w-5xl space-y-4 p-4">
      <div className="rounded-2xl bg-gradient-to-br from-amber-900 via-amber-700 to-yellow-500 p-4 text-white shadow-lg">
        <div className="flex items-center gap-3">
          <Link
            to="/feed"
            aria-label="Back to ATFUN"
            className="rounded-full border border-white/40 px-3 py-2"
          >
            ←
          </Link>
          <h1 className="text-xl font-black">ATFUN SHOPPING</h1>
        </div>
        <p className="mt-2 text-sm font-semibold">
          A marketplace for buyers and sellers around the world.
        </p>
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-950">
          <b>Local development mode.</b> Listings, baskets and test orders are stored on this
          device. Public listings, payments, seller verification, shipping and cross-device orders
          are not connected.
        </div>
      </div>
      <nav className="grid grid-cols-2 gap-2 sm:grid-cols-4" aria-label="Shopping sections">
        {(
          [
            ["browse", "🛍️ Browse products"],
            ["sell", "🏪 Sell on ATFUN"],
            ["cart", "🛒 My basket"],
            ["orders", "📦 My orders"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            aria-pressed={tab === id}
            className={`min-h-14 rounded-xl border px-3 py-2 text-sm font-extrabold ${tab === id ? "border-green-800 bg-green-700 text-white" : "border-blue-900 bg-gradient-to-b from-sky-400 to-blue-700 text-white shadow-[0_4px_0_#173f73]"}`}
          >
            {label}
            {id === "cart"
              ? ` (${Object.values(state.cart).reduce((a, b) => a + Number(b), 0)})`
              : ""}
          </button>
        ))}
      </nav>
      {tab === "browse" && (
        <div className="space-y-4">
          <div className="flex gap-2">
            <input
              className={field}
              aria-label="Search products"
              placeholder="Search products, shops or categories"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setQuery(query.trim())}
              className="rounded-xl bg-blue-700 px-4 font-bold text-white"
            >
              Search
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {shopCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                aria-pressed={category === cat}
                className={`rounded-full border px-3 py-2 text-xs font-bold ${category === cat ? "border-green-700 bg-green-700 text-white" : "border-border bg-card"}`}
              >
                {cat}
              </button>
            ))}
          </div>
          <h2 className="text-lg font-extrabold">Discover products ({filtered.length})</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {filtered.map((p) => (
              <article
                key={p.id}
                className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border bg-card"
              >
                <div className="flex h-28 items-center justify-center overflow-hidden bg-sky-50 text-4xl">
                  {p.image ? (
                    <img
                      src={p.image}
                      alt={p.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    p.emoji
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-2 p-3">
                  <b className="line-clamp-2 text-sm">{p.name}</b>
                  <span className="font-black text-green-700">
                    {p.currency} {p.priceValue.toLocaleString()}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {p.sellerName || p.category}
                  </span>
                  {p.demo && (
                    <span className="w-fit rounded-full bg-amber-100 px-2 py-1 text-[10px] font-bold text-amber-900">
                      Sample item
                    </span>
                  )}
                  <div className="mt-auto grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => addToCart(p.id)}
                      className="min-h-10 rounded-lg bg-blue-700 px-2 text-xs font-bold text-white"
                    >
                      Add to basket
                    </button>
                    <button
                      type="button"
                      onClick={() => saveProduct(p.id)}
                      className="min-h-10 rounded-lg border border-border px-2 text-xs font-bold"
                    >
                      {state.saved.includes(p.id) ? "♥ Saved" : "♡ Save"}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          {!filtered.length && (
            <p className="text-sm text-muted-foreground">
              No products match your search. Try another word or category.
            </p>
          )}
          <div className="space-y-2">
            <h3 className="font-extrabold">Saved products ({state.saved.length})</h3>
            {state.saved.map((id) => {
              const p = catalog.find((x) => x.id === id);
              return p ? (
                <div
                  key={id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card p-3"
                >
                  <b className="text-sm">{p.name}</b>
                  <button
                    type="button"
                    onClick={() => saveProduct(id)}
                    className="rounded-full border border-border px-3 py-2 text-xs font-bold"
                  >
                    Remove
                  </button>
                </div>
              ) : null;
            })}
          </div>
        </div>
      )}
      {tab === "sell" && (
        <div className="space-y-4">
          <h2 className="text-lg font-extrabold">Seller registration & shop</h2>
          <div className="space-y-3 rounded-xl border border-border bg-card p-4">
            <label className="block text-sm font-bold">
              Shop or business name
              <input
                className={field + " mt-1"}
                maxLength={70}
                value={sellerName}
                onChange={(e) => setSellerName(e.target.value)}
                placeholder="Your shop name"
              />
            </label>
            <label className="block text-sm font-bold">
              Seller contact email or phone
              <input
                className={field + " mt-1"}
                maxLength={100}
                value={sellerContact}
                onChange={(e) => setSellerContact(e.target.value)}
                placeholder="Business contact"
              />
            </label>
            <label className="block text-sm font-bold">
              Country
              <input
                className={field + " mt-1"}
                maxLength={60}
                value={sellerCountry}
                onChange={(e) => setSellerCountry(e.target.value)}
                placeholder="Country"
              />
            </label>
            <button
              type="button"
              onClick={saveSeller}
              className="min-h-11 rounded-xl bg-primary px-4 font-bold text-primary-foreground"
            >
              Save seller profile
            </button>
          </div>
          <h3 className="font-extrabold">{editingId ? "Edit product" : "Add a product"}</h3>
          <div className="space-y-3 rounded-xl border border-border bg-card p-4">
            <label className="block text-sm font-bold">
              Product name
              <input
                className={field + " mt-1"}
                maxLength={90}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="What are you selling?"
              />
            </label>
            <label className="block text-sm font-bold">
              Category
              <select
                className={field + " mt-1"}
                value={productCategory}
                onChange={(e) => setProductCategory(e.target.value)}
              >
                {shopCategories
                  .filter((x) => x !== "All")
                  .map((x) => (
                    <option key={x}>{x}</option>
                  ))}
              </select>
            </label>
            <label className="block text-sm font-bold">
              Description
              <textarea
                className={field + " mt-1"}
                rows={4}
                maxLength={1200}
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="Describe the product, condition and important details"
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-sm font-bold">
                Price
                <input
                  className={field + " mt-1"}
                  type="number"
                  min="1"
                  max="999999999"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
              </label>
              <label className="block text-sm font-bold">
                Currency
                <select
                  className={field + " mt-1"}
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                >
                  {["KES", "USD", "EUR", "GBP", "UGX", "TZS", "NGN"].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className="block text-sm font-bold">
              Product image URL (optional)
              <input
                className={field + " mt-1"}
                type="url"
                maxLength={500}
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://…"
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={saveProductListing}
                className="min-h-11 rounded-xl bg-primary px-4 font-bold text-primary-foreground"
              >
                {editingId ? "Save changes" : "Publish product locally"}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setName("");
                    setDesc("");
                    setPrice("");
                    setImageUrl("");
                  }}
                  className="min-h-11 rounded-xl border border-border px-4 font-bold"
                >
                  Cancel edit
                </button>
              )}
            </div>
          </div>
          <h3 className="font-extrabold">
            Your products (
            {
              state.products.filter((p) => p.sellerId === String(userId) && p.status !== "deleted")
                .length
            }
            )
          </h3>
          {state.products
            .filter((p) => p.sellerId === String(userId) && p.status !== "deleted")
            .map((p) => (
              <article
                key={p.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3"
              >
                <div className="min-w-0">
                  <b>{p.name}</b>
                  <p className="text-xs text-muted-foreground">
                    {p.category} · {p.currency} {p.priceValue.toLocaleString()}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => editProduct(p)}
                    className="rounded-full border border-border px-3 py-2 text-xs font-bold"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      persist({
                        ...state,
                        products: state.products.map((x) =>
                          x.id === p.id ? { ...x, status: "deleted" } : x,
                        ),
                      })
                    }
                    className="rounded-full border border-border px-3 py-2 text-xs font-bold"
                  >
                    Delete
                  </button>
                </div>
              </article>
            ))}
        </div>
      )}
      {tab === "cart" && (
        <div className="space-y-3">
          <h2 className="text-lg font-extrabold">
            Shopping basket ({cartRows.reduce((a, x) => a + x.quantity, 0)} items)
          </h2>
          {cartRows.length ? (
            cartRows.map(({ product: p, quantity }) => (
              <article
                key={p.id}
                className="flex items-center gap-3 rounded-xl border border-border bg-card p-3"
              >
                <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-sky-50 text-2xl">
                  {p.image ? (
                    <img src={p.image} alt="" className="h-full w-full object-cover" />
                  ) : (
                    p.emoji
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <b className="text-sm">{p.name}</b>
                  <p className="text-xs text-muted-foreground">
                    {p.currency} {p.priceValue.toLocaleString()} × {quantity}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => addToCart(p.id, -1)}
                      className="rounded-lg border px-3 py-1"
                    >
                      −
                    </button>
                    <b>{quantity}</b>
                    <button
                      type="button"
                      onClick={() => addToCart(p.id)}
                      className="rounded-lg border px-3 py-1"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => addToCart(p.id, -quantity)}
                      className="rounded-lg border px-3 py-1 text-xs"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </article>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">
              Your basket is empty. Browse products to add items.
            </p>
          )}
          {cartRows.length > 0 && (
            <div className="space-y-3 rounded-xl border border-border bg-card p-4">
              <b className="text-lg">
                Estimated total:{" "}
                {cartRows.every((x) => x.product.currency === cartRows[0]?.product.currency)
                  ? (cartRows[0]?.product.currency ?? "Multiple currencies")
                  : "Multiple currencies"}{" "}
                {cartTotal.toLocaleString()}
              </b>
              <label className="block text-sm font-bold">
                Delivery address
                <textarea
                  className={field + " mt-1"}
                  maxLength={300}
                  rows={3}
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                />
              </label>
              <label className="block text-sm font-bold">
                Contact phone
                <input
                  className={field + " mt-1"}
                  maxLength={30}
                  value={deliveryPhone}
                  onChange={(e) => setDeliveryPhone(e.target.value)}
                />
              </label>
              <button
                type="button"
                onClick={checkout}
                className="min-h-12 w-full rounded-xl bg-primary px-4 font-extrabold text-primary-foreground"
              >
                Place demo order
              </button>
              <button
                type="button"
                onClick={() => persist({ ...state, cart: {} })}
                className="min-h-11 w-full rounded-xl border border-border px-4 font-bold"
              >
                Clear basket
              </button>
              <p className="text-xs text-muted-foreground">
                Demo order only. No payment is taken, no seller is notified and no delivery is
                arranged.
              </p>
            </div>
          )}
        </div>
      )}
      {tab === "orders" && (
        <div className="space-y-3">
          <h2 className="text-lg font-extrabold">My order history</h2>
          {state.orders.length ? (
            state.orders.map((o) => (
              <article key={o.id} className="space-y-2 rounded-xl border border-border bg-card p-4">
                <div className="flex justify-between gap-2">
                  <b>Order {o.id}</b>
                  <span className="text-xs text-muted-foreground">Local test order</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {new Date(o.createdAt).toLocaleString()}
                </p>
                {o.items.map((item, i) => (
                  <div key={i} className="flex justify-between gap-2 text-sm">
                    <span>
                      {item.name} × {item.quantity}
                    </span>
                    <b>
                      {item.currency} {(item.priceValue * item.quantity).toLocaleString()}
                    </b>
                  </div>
                ))}
                <b>
                  Total: {o.currency} {o.total.toLocaleString()}
                </b>
                <p className="text-xs text-muted-foreground">{o.note}</p>
              </article>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">No orders yet. Demo orders appear here.</p>
          )}
        </div>
      )}
      <div className="rounded-xl border border-border bg-card p-4">
        <h3 className="font-extrabold">Buyer and seller safety</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          <li>Check product details and seller identity before buying.</li>
          <li>Never share passwords or one-time verification codes.</li>
          <li>Do not send money outside a verified checkout.</li>
          <li>Keep order records and report suspicious listings.</li>
        </ul>
      </div>
    </section>
  );
}

type BiblePassage = {
  id: string;
  book: string;
  chapter: number;
  title: string;
  verses: { n: number; text: string }[];
  theme: string;
};
type BibleState = { bookmarks: string[]; notes: Record<string, string>; completed: string[] };
const biblePassages: BiblePassage[] = [
  {
    id: "psalm23",
    book: "Psalms",
    chapter: 23,
    title: "The LORD is my shepherd",
    theme: "Comfort and trust",
    verses: [
      { n: 1, text: "The LORD is my shepherd; I shall not want." },
      {
        n: 2,
        text: "He maketh me to lie down in green pastures: he leadeth me beside the still waters.",
      },
      {
        n: 3,
        text: "He restoreth my soul: he leadeth me in the paths of righteousness for his name's sake.",
      },
      {
        n: 4,
        text: "Yea, though I walk through the valley of the shadow of death, I will fear no evil: for thou art with me; thy rod and thy staff they comfort me.",
      },
      {
        n: 5,
        text: "Thou preparest a table before me in the presence of mine enemies: thou anointest my head with oil; my cup runneth over.",
      },
      {
        n: 6,
        text: "Surely goodness and mercy shall follow me all the days of my life: and I will dwell in the house of the LORD for ever.",
      },
    ],
  },
  {
    id: "john1",
    book: "John",
    chapter: 1,
    title: "The Word made flesh",
    theme: "Jesus Christ",
    verses: [
      {
        n: 1,
        text: "In the beginning was the Word, and the Word was with God, and the Word was God.",
      },
      { n: 2, text: "The same was in the beginning with God." },
      {
        n: 3,
        text: "All things were made by him; and without him was not any thing made that was made.",
      },
      { n: 4, text: "In him was life; and the life was the light of men." },
      { n: 5, text: "And the light shineth in darkness; and the darkness comprehended it not." },
    ],
  },
  {
    id: "gen1",
    book: "Genesis",
    chapter: 1,
    title: "The creation",
    theme: "Creation",
    verses: [
      { n: 1, text: "In the beginning God created the heaven and the earth." },
      {
        n: 2,
        text: "And the earth was without form, and void; and darkness was upon the face of the deep. And the Spirit of God moved upon the face of the waters.",
      },
      { n: 3, text: "And God said, Let there be light: and there was light." },
      {
        n: 4,
        text: "And God saw the light, that it was good: and God divided the light from the darkness.",
      },
    ],
  },
  {
    id: "matt6",
    book: "Matthew",
    chapter: 6,
    title: "Trust and prayer",
    theme: "Prayer and worry",
    verses: [
      {
        n: 9,
        text: "After this manner therefore pray ye: Our Father which art in heaven, Hallowed be thy name.",
      },
      { n: 10, text: "Thy kingdom come. Thy will be done in earth, as it is in heaven." },
      { n: 11, text: "Give us this day our daily bread." },
      { n: 12, text: "And forgive us our debts, as we forgive our debtors." },
      {
        n: 13,
        text: "And lead us not into temptation, but deliver us from evil: For thine is the kingdom, and the power, and the glory, for ever. Amen.",
      },
      {
        n: 25,
        text: "Therefore I say unto you, Take no thought for your life, what ye shall eat, or what ye shall drink; nor yet for your body, what ye shall put on.",
      },
      {
        n: 33,
        text: "But seek ye first the kingdom of God, and his righteousness; and all these things shall be added unto you.",
      },
    ],
  },
  {
    id: "prov3",
    book: "Proverbs",
    chapter: 3,
    title: "Trust in the LORD",
    theme: "Wisdom",
    verses: [
      {
        n: 5,
        text: "Trust in the LORD with all thine heart; and lean not unto thine own understanding.",
      },
      { n: 6, text: "In all thy ways acknowledge him, and he shall direct thy paths." },
      { n: 7, text: "Be not wise in thine own eyes: fear the LORD, and depart from evil." },
    ],
  },
  {
    id: "rom8",
    book: "Romans",
    chapter: 8,
    title: "Life in the Spirit",
    theme: "Hope",
    verses: [
      {
        n: 1,
        text: "There is therefore now no condemnation to them which are in Christ Jesus, who walk not after the flesh, but after the Spirit.",
      },
      {
        n: 28,
        text: "And we know that all things work together for good to them that love God, to them who are the called according to his purpose.",
      },
      {
        n: 38,
        text: "For I am persuaded, that neither death, nor life, nor angels, nor principalities, nor powers, nor things present, nor things to come,",
      },
      {
        n: 39,
        text: "Nor height, nor depth, nor any other creature, shall be able to separate us from the love of God, which is in Christ Jesus our Lord.",
      },
    ],
  },
  {
    id: "1cor13",
    book: "1 Corinthians",
    chapter: 13,
    title: "The way of love",
    theme: "Love",
    verses: [
      {
        n: 4,
        text: "Charity suffereth long, and is kind; charity envieth not; charity vaunteth not itself, is not puffed up,",
      },
      {
        n: 5,
        text: "Doth not behave itself unseemly, seeketh not her own, is not easily provoked, thinketh no evil;",
      },
      { n: 6, text: "Rejoiceth not in iniquity, but rejoiceth in the truth;" },
      {
        n: 7,
        text: "Beareth all things, believeth all things, hopeth all things, endureth all things.",
      },
      {
        n: 13,
        text: "And now abideth faith, hope, charity, these three; but the greatest of these is charity.",
      },
    ],
  },
  {
    id: "phil4",
    book: "Philippians",
    chapter: 4,
    title: "Peace and contentment",
    theme: "Peace",
    verses: [
      {
        n: 6,
        text: "Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God.",
      },
      {
        n: 7,
        text: "And the peace of God, which passeth all understanding, shall keep your hearts and minds through Christ Jesus.",
      },
      {
        n: 8,
        text: "Finally, brethren, whatsoever things are true, whatsoever things are honest, whatsoever things are just, whatsoever things are pure, whatsoever things are lovely, whatsoever things are of good report; if there be any virtue, and if there be any praise, think on these things.",
      },
    ],
  },
  {
    id: "isa40",
    book: "Isaiah",
    chapter: 40,
    title: "Strength for the weary",
    theme: "Strength",
    verses: [
      {
        n: 29,
        text: "He giveth power to the faint; and to them that have no might he increaseth strength.",
      },
      {
        n: 30,
        text: "Even the youths shall faint and be weary, and the young men shall utterly fall:",
      },
      {
        n: 31,
        text: "But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint.",
      },
    ],
  },
  {
    id: "eph6",
    book: "Ephesians",
    chapter: 6,
    title: "The whole armour of God",
    theme: "Faith",
    verses: [
      {
        n: 10,
        text: "Finally, my brethren, be strong in the Lord, and in the power of his might.",
      },
      {
        n: 11,
        text: "Put on the whole armour of God, that ye may be able to stand against the wiles of the devil.",
      },
      {
        n: 13,
        text: "Wherefore take unto you the whole armour of God, that ye may be able to withstand in the evil day, and having done all, to stand.",
      },
    ],
  },
  {
    id: "josh1",
    book: "Joshua",
    chapter: 1,
    title: "Be strong and courageous",
    theme: "Courage",
    verses: [
      {
        n: 8,
        text: "This book of the law shall not depart out of thy mouth; but thou shalt meditate therein day and night, that thou mayest observe to do according to all that is written therein: for then thou shalt make thy way prosperous, and then thou shalt have good success.",
      },
      {
        n: 9,
        text: "Have not I commanded thee? Be strong and of a good courage; be not afraid, neither be thou dismayed: for the LORD thy God is with thee whithersoever thou goest.",
      },
    ],
  },
];
const emptyBibleState: BibleState = { bookmarks: [], notes: {}, completed: [] };
function BibleCenter() {
  const { userId } = Route.useRouteContext();
  const storageKey = `atfun_bible_v1_${userId}`;
  const [state, setState] = useState<BibleState>(emptyBibleState);
  const [loaded, setLoaded] = useState(false);
  const [query, setQuery] = useState("");
  const [theme, setTheme] = useState("All");
  const [selected, setSelected] = useState("psalm23");
  const [noteDraft, setNoteDraft] = useState("");
  const [tab, setTab] = useState("read");
  useEffect(() => {
    try {
      const parsed = JSON.parse(
        window.localStorage.getItem(storageKey) || "{}",
      ) as Partial<BibleState>;
      setState({
        bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
        notes: parsed.notes && typeof parsed.notes === "object" ? parsed.notes : {},
        completed: Array.isArray(parsed.completed) ? parsed.completed : [],
      });
    } catch {
      toast.error("Saved Bible study data could not be read.");
    } finally {
      setLoaded(true);
    }
  }, [storageKey]);
  function persist(next: BibleState) {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
      setState(next);
      return true;
    } catch {
      toast.error("Could not save Bible study data on this device.");
      return false;
    }
  }
  const passage = biblePassages.find((p) => p.id === selected) || biblePassages[0];
  const filtered = biblePassages.filter(
    (p) =>
      (theme === "All" || p.theme === theme) &&
      (!query.trim() ||
        [p.book, p.title, p.theme, ...p.verses.map((v) => v.text)]
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase())),
  );
  const themes = ["All", ...Array.from(new Set(biblePassages.map((p) => p.theme)))];
  function choose(id: string) {
    setSelected(id);
    setNoteDraft(state.notes[id] || "");
    setTab("read");
  }
  function toggleBookmark(id: string) {
    persist({
      ...state,
      bookmarks: state.bookmarks.includes(id)
        ? state.bookmarks.filter((x) => x !== id)
        : [...state.bookmarks, id],
    });
  }
  function saveNote() {
    persist({ ...state, notes: { ...state.notes, [selected]: noteDraft } });
    toast.success("Study note saved on this device.");
  }
  function toggleComplete(id: string) {
    persist({
      ...state,
      completed: state.completed.includes(id)
        ? state.completed.filter((x) => x !== id)
        : [...state.completed, id],
    });
  }
  const field = "w-full rounded-xl border border-border bg-background px-3 py-3 text-sm";
  if (!loaded) return <section className="p-4">Loading Bible reading area…</section>;
  if (!passage)
    return <section className="p-4">No Bible reading selections are available.</section>;
  return (
    <section className="mx-auto w-full max-w-3xl space-y-4 p-4">
      <div className="rounded-2xl bg-gradient-to-br from-violet-950 via-violet-800 to-indigo-600 p-4 text-white shadow-lg">
        <div className="flex items-center gap-3">
          <Link
            to="/feed"
            aria-label="Back to ATFUN"
            className="rounded-full border border-white/40 px-3 py-2"
          >
            ←
          </Link>
          <span className="text-2xl">✝️</span>
          <h1 className="text-xl font-black">ATFUN BIBLE</h1>
        </div>
        <p className="mt-2 text-sm text-violet-100">
          Read selected King James Version passages, keep study notes and track your reading.
        </p>
        <p className="mt-3 rounded-xl border border-white/20 bg-white/10 p-3 text-xs leading-5">
          This workspace includes a curated KJV reading selection, not the complete Bible. Verse
          references and text are displayed from the King James Version (public domain). Your notes,
          bookmarks and progress remain on this device.
        </p>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {(
          [
            ["read", "📖 Read"],
            ["saved", "🔖 Bookmarks"],
            ["notes", "📝 Study notes"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            aria-pressed={tab === id}
            className={`min-h-11 rounded-xl border px-2 py-2 text-xs font-extrabold sm:text-sm ${tab === id ? "border-violet-800 bg-violet-800 text-white" : "border-border bg-card"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "read" && (
        <div className="space-y-4">
          <label className="block text-sm font-bold">
            Search passages
            <input
              className={field + " mt-1"}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search a word, theme or Bible book…"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            {themes.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTheme(t)}
                aria-pressed={theme === t}
                className={`rounded-full border px-3 py-2 text-xs font-bold ${theme === t ? "border-violet-800 bg-violet-800 text-white" : "border-border bg-card"}`}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
            <div className="space-y-2">
              <h2 className="font-extrabold">Reading selection</h2>
              {filtered.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => choose(p.id)}
                  className={`w-full rounded-xl border p-3 text-left ${selected === p.id ? "border-violet-700 bg-violet-50 dark:bg-violet-950/30" : "border-border bg-card"}`}
                >
                  <b className="block text-sm">
                    {p.book} {p.chapter}
                  </b>
                  <span className="text-xs text-muted-foreground">{p.title}</span>
                  <span className="mt-1 block text-[11px] text-muted-foreground">
                    {p.theme} · {p.verses.length} selected verses
                  </span>
                </button>
              ))}
            </div>
            <article className="space-y-3 rounded-xl border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-violet-700">
                    King James Version
                  </p>
                  <h2 className="text-xl font-black">
                    {passage.book} {passage.chapter}
                  </h2>
                  <p className="text-sm text-muted-foreground">{passage.title}</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleBookmark(passage.id)}
                  className="rounded-full border border-border px-3 py-2 text-xs font-bold"
                >
                  {state.bookmarks.includes(passage.id) ? "★ Saved" : "☆ Save"}
                </button>
              </div>
              <div className="space-y-3">
                {passage.verses.map((v) => (
                  <p key={v.n} className="text-sm leading-7">
                    <sup className="mr-2 font-extrabold text-violet-700">{v.n}</sup>
                    {v.text}
                  </p>
                ))}
              </div>
              <button
                type="button"
                onClick={() => toggleComplete(passage.id)}
                className={`min-h-11 w-full rounded-xl border px-4 font-bold ${state.completed.includes(passage.id) ? "border-green-700 bg-green-50 text-green-800" : "border-border"}`}
              >
                {state.completed.includes(passage.id)
                  ? "✓ Marked as read — undo"
                  : "Mark this selection as read"}
              </button>
              <label className="block text-sm font-bold">
                Reflection / study note
                <textarea
                  className={field + " mt-1"}
                  rows={4}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="What stands out to you in this passage?"
                />
              </label>
              <button
                type="button"
                onClick={saveNote}
                className="min-h-11 rounded-xl bg-violet-800 px-4 font-bold text-white"
              >
                Save study note
              </button>
            </article>
          </div>
          <p className="text-xs text-muted-foreground">
            Showing {filtered.length} curated reading selections. This is not a complete
            verse-by-verse Bible search.
          </p>
        </div>
      )}
      {tab === "saved" && (
        <div className="space-y-2">
          <h2 className="text-lg font-extrabold">Bookmarked passages</h2>
          {state.bookmarks.length ? (
            state.bookmarks.map((id) => {
              const p = biblePassages.find((x) => x.id === id);
              return p ? (
                <button
                  key={id}
                  type="button"
                  onClick={() => choose(id)}
                  className="w-full rounded-xl border border-border bg-card p-3 text-left"
                >
                  <b>
                    {p.book} {p.chapter}
                  </b>
                  <span className="block text-xs text-muted-foreground">{p.title}</span>
                </button>
              ) : null;
            })
          ) : (
            <p className="text-sm text-muted-foreground">
              No bookmarks yet. Save a passage while reading.
            </p>
          )}
        </div>
      )}
      {tab === "notes" && (
        <div className="space-y-2">
          <h2 className="text-lg font-extrabold">My study notes</h2>
          {Object.entries(state.notes).filter(([, v]) => v.trim()).length ? (
            Object.entries(state.notes)
              .filter(([, v]) => v.trim())
              .map(([id, note]) => {
                const p = biblePassages.find((x) => x.id === id);
                return (
                  <article key={id} className="rounded-xl border border-border bg-card p-3">
                    <button
                      type="button"
                      onClick={() => choose(id)}
                      className="font-extrabold text-violet-700 underline"
                    >
                      {p ? `${p.book} ${p.chapter}` : id}
                    </button>
                    <p className="mt-2 whitespace-pre-wrap text-sm">{note}</p>
                  </article>
                );
              })
          ) : (
            <p className="text-sm text-muted-foreground">No study notes yet.</p>
          )}
        </div>
      )}
      <div className="rounded-xl border border-border bg-card p-4">
        <h3 className="font-extrabold">Reading progress</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          {state.completed.length} of {biblePassages.length} curated selections marked as read.
        </p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-violet-700"
            style={{
              width: `${Math.min(100, (state.completed.length / biblePassages.length) * 100)}%`,
            }}
          />
        </div>
      </div>
    </section>
  );
}

type AtfunEvent = {
  id: string;
  title: string;
  category: string;
  date: string;
  venue: string;
  price: string;
  capacity: number | null;
  description: string;
  ownerId: string;
  attendees: string[];
  createdAt: number;
};
type PersonalEvent = { id: string; title: string; date: string; details: string };
type EventState = { saved: string[]; personal: PersonalEvent[]; hosted: AtfunEvent[] };
const emptyEventState: EventState = { saved: [], personal: [], hosted: [] };
const sampleEvents: AtfunEvent[] = [
  {
    id: "sample-school-fair",
    title: "School & Learning Fair",
    category: "Education",
    date: "",
    venue: "Community or school venue",
    price: "To be announced",
    capacity: null,
    description: "Explore learning resources, clubs and study opportunities.",
    ownerId: "sample",
    attendees: [],
    createdAt: 0,
  },
  {
    id: "sample-creative-day",
    title: "Creative Arts Day",
    category: "Arts & Culture",
    date: "",
    venue: "Local community venue",
    price: "To be announced",
    capacity: null,
    description: "A demonstration listing for art, music and creative showcases.",
    ownerId: "sample",
    attendees: [],
    createdAt: 0,
  },
  {
    id: "sample-tech-workshop",
    title: "Beginner Technology Workshop",
    category: "Technology",
    date: "",
    venue: "Learning centre",
    price: "To be announced",
    capacity: null,
    description: "An example event for digital skills and technology learning.",
    ownerId: "sample",
    attendees: [],
    createdAt: 0,
  },
  {
    id: "sample-community-cleanup",
    title: "Community Service Day",
    category: "Community",
    date: "",
    venue: "Organised public meeting point",
    price: "To be announced",
    capacity: null,
    description: "A sample listing for a supervised community activity.",
    ownerId: "sample",
    attendees: [],
    createdAt: 0,
  },
  {
    id: "sample-sports-day",
    title: "Youth Sports Festival",
    category: "Sports",
    date: "",
    venue: "Sports ground",
    price: "To be announced",
    capacity: null,
    description: "A sample listing for friendly sports and teamwork.",
    ownerId: "sample",
    attendees: [],
    createdAt: 0,
  },
];
function EventsCenter() {
  const { userId } = Route.useRouteContext();
  const storageKey = `atfun_events_v1_${userId}`;
  const [state, setState] = useState<EventState>(emptyEventState);
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState("discover");
  const [category, setCategory] = useState("All");
  const [title, setTitle] = useState("");
  const [eventCategory, setEventCategory] = useState("Education");
  const [date, setDate] = useState("");
  const [venue, setVenue] = useState("");
  const [price, setPrice] = useState("Free");
  const [capacity, setCapacity] = useState("");
  const [description, setDescription] = useState("");
  const [personalTitle, setPersonalTitle] = useState("");
  const [personalDate, setPersonalDate] = useState("");
  const [personalDetails, setPersonalDetails] = useState("");
  const categories = ["All", "Education", "Arts & Culture", "Technology", "Community", "Sports"];
  useEffect(() => {
    try {
      const parsed = JSON.parse(
        window.localStorage.getItem(storageKey) || "{}",
      ) as Partial<EventState>;
      setState({
        saved: Array.isArray(parsed.saved) ? parsed.saved : [],
        personal: Array.isArray(parsed.personal) ? parsed.personal : [],
        hosted: Array.isArray(parsed.hosted) ? parsed.hosted : [],
      });
    } catch {
      toast.error("Saved event data could not be loaded.");
    } finally {
      setLoaded(true);
    }
  }, [storageKey]);
  function persist(next: EventState) {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
      setState(next);
      return true;
    } catch {
      toast.error("Could not save event data on this device.");
      return false;
    }
  }
  const events = [...sampleEvents, ...state.hosted];
  function saveEvent(id: string) {
    persist({
      ...state,
      saved: state.saved.includes(id) ? state.saved.filter((x) => x !== id) : [...state.saved, id],
    });
  }
  function createEvent(e: React.FormEvent) {
    e.preventDefault();
    const clean = title.trim();
    const dt = new Date(date);
    const cap = capacity ? Number(capacity) : null;
    if (
      clean.length < 3 ||
      !date ||
      Number.isNaN(dt.getTime()) ||
      dt.getTime() < Date.now() ||
      !venue.trim() ||
      (cap !== null && (!Number.isInteger(cap) || cap < 1 || cap > 100000))
    ) {
      toast.error("Check the event name, future date, venue and capacity.");
      return;
    }
    const item: AtfunEvent = {
      id: `evt_${crypto.randomUUID()}`,
      title: clean,
      category: eventCategory,
      date,
      venue: venue.trim().slice(0, 120),
      price: price.trim().slice(0, 40) || "To be announced",
      capacity: cap,
      description: description.trim().slice(0, 500),
      ownerId: userId,
      attendees: [],
      createdAt: Date.now(),
    };
    if (persist({ ...state, hosted: [item, ...state.hosted].slice(0, 100) })) {
      setTitle("");
      setDate("");
      setVenue("");
      setPrice("Free");
      setCapacity("");
      setDescription("");
      setTab("my-events");
      toast.success("Event listing saved on this device.");
    }
  }
  function register(item: AtfunEvent) {
    if (item.ownerId === "sample") {
      toast.info("This is a demonstration event, not a confirmed event.");
      return;
    }
    if (item.ownerId === userId) {
      toast.info("You are the organiser of this listing.");
      return;
    }
    const updated = state.hosted.map((x) =>
      x.id === item.id
        ? {
            ...x,
            attendees: x.attendees.includes(userId)
              ? x.attendees.filter((a) => a !== userId)
              : [...x.attendees, userId],
          }
        : x,
    );
    persist({ ...state, hosted: updated });
    toast.success(
      item.attendees.includes(userId)
        ? "Registration interest removed."
        : "Your interest was recorded on this device.",
    );
  }
  function addPersonal(e: React.FormEvent) {
    e.preventDefault();
    if (!personalTitle.trim() || !personalDate || Number.isNaN(new Date(personalDate).getTime())) {
      toast.error("Enter a title and valid date.");
      return;
    }
    const item = {
      id: `personal_${crypto.randomUUID()}`,
      title: personalTitle.trim().slice(0, 100),
      date: personalDate,
      details: personalDetails.trim().slice(0, 240),
    };
    if (persist({ ...state, personal: [item, ...state.personal].slice(0, 100) })) {
      setPersonalTitle("");
      setPersonalDate("");
      setPersonalDetails("");
      toast.success("Personal event saved.");
    }
  }
  function exportCalendar(item: PersonalEvent | AtfunEvent) {
    const dt = new Date(item.date);
    if (Number.isNaN(dt.getTime())) {
      toast.error("This event does not have a valid date.");
      return;
    }
    const stamp = (d: Date) =>
      d
        .toISOString()
        .replace(/[-:]/g, "")
        .replace(/\\.\\d{3}/, "");
    const clean = (s: string) =>
      s
        .replace(/\\\\/g, "\\\\\\\\")
        .replace(/\\n/g, "\\\\n")
        .replace(/,/g, "\\\\,")
        .replace(/;/g, "\\\\;");
    const end = new Date(dt.getTime() + 60 * 60 * 1000);
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//ATFUN//Events//EN",
      "BEGIN:VEVENT",
      `UID:${clean(item.id)}@atfun.local`,
      `DTSTAMP:${stamp(new Date())}`,
      `DTSTART:${stamp(dt)}`,
      `DTEND:${stamp(end)}`,
      `SUMMARY:${clean(item.title)}`,
      `DESCRIPTION:${clean("details" in item ? item.details : item.description)}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ];
    const blob = new Blob([lines.join("\\r\\n")], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "atfun-event.ics";
    a.click();
    URL.revokeObjectURL(url);
  }
  if (!loaded) return <section className="p-4">Loading Events & Tickets Center…</section>;
  const filtered = events.filter((x) => category === "All" || x.category === category);
  const field = "w-full rounded-xl border border-border bg-background px-3 py-3 text-sm";
  return (
    <section className="mx-auto w-full max-w-3xl space-y-4 p-4">
      <div className="rounded-2xl bg-gradient-to-br from-amber-500 via-orange-500 to-rose-600 p-4 text-white shadow-lg">
        <div className="flex items-center gap-3">
          <Link to="/communities" className="rounded-full border border-white/50 px-3 py-2">
            ← Communities
          </Link>
          <span className="text-2xl">🎟️</span>
          <h1 className="text-xl font-black">ATFUN Events & Tickets Center</h1>
        </div>
        <p className="mt-2 text-sm text-orange-50">
          Discover event ideas, organise activities and keep your personal calendar.
        </p>
        <p className="mt-3 rounded-xl border border-white/25 bg-white/10 p-3 text-xs leading-5">
          Sample listings are demonstrations, not confirmed events. Public event publishing, ticket
          inventory, payments and QR entry are not connected. Your personal entries and event drafts
          are saved only on this device.
        </p>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {(
          [
            ["discover", "🎫 Discover"],
            ["organise", "➕ Organise"],
            ["calendar", "🗓️ My calendar"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            aria-pressed={tab === id}
            className={`min-h-11 rounded-xl border px-2 py-2 text-xs font-extrabold sm:text-sm ${tab === id ? "border-amber-600 bg-amber-600 text-white" : "border-border bg-card"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "discover" && (
        <div className="space-y-3">
          <h2 className="text-lg font-extrabold">Browse event categories</h2>
          <div className="flex flex-wrap gap-2">
            {categories.map((x) => (
              <button
                key={x}
                type="button"
                onClick={() => setCategory(x)}
                className={`rounded-full border px-3 py-2 text-xs font-bold ${category === x ? "border-amber-600 bg-amber-600 text-white" : "border-border bg-card"}`}
              >
                {x}
              </button>
            ))}
          </div>
          {filtered.map((item) => (
            <article key={item.id} className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-amber-700">
                    {item.category} ·{" "}
                    {item.ownerId === "sample" ? "Sample listing" : "ATFUN member listing"}
                  </p>
                  <h3 className="mt-1 text-lg font-extrabold">{item.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {item.date ? new Date(item.date).toLocaleString() : "Date to be announced"} ·{" "}
                    {item.venue}
                  </p>
                </div>
                <span className="text-2xl">🎟️</span>
              </div>
              <p className="mt-2 text-sm">{item.description}</p>
              <p className="mt-2 text-xs text-muted-foreground">
                {item.price}
                {item.capacity ? ` · ${item.attendees.length}/${item.capacity} interested` : ""}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => saveEvent(item.id)}
                  className="rounded-full border border-border px-3 py-2 text-xs font-bold"
                >
                  {state.saved.includes(item.id) ? "★ Saved" : "☆ Save event"}
                </button>
                {item.ownerId !== "sample" && (
                  <button
                    type="button"
                    onClick={() => register(item)}
                    className="rounded-full bg-amber-600 px-3 py-2 text-xs font-bold text-white"
                  >
                    {item.attendees.includes(userId) ? "Remove interest" : "Register interest"}
                  </button>
                )}
              </div>
            </article>
          ))}
          {filtered.length === 0 && (
            <p className="rounded-xl bg-card p-5 text-center text-sm text-muted-foreground">
              No events in this category yet.
            </p>
          )}
        </div>
      )}
      {tab === "organise" && (
        <form
          onSubmit={createEvent}
          className="space-y-3 rounded-xl border border-border bg-card p-4"
        >
          <h2 className="text-lg font-extrabold">Organise an event</h2>
          <label className="block text-sm font-bold">
            Event name
            <input
              className={field + " mt-1"}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={90}
              required
              placeholder="ATFUN Community Meetup"
            />
          </label>
          <label className="block text-sm font-bold">
            Category
            <select
              className={field + " mt-1"}
              value={eventCategory}
              onChange={(e) => setEventCategory(e.target.value)}
            >
              {categories
                .filter((x) => x !== "All")
                .map((x) => (
                  <option key={x}>{x}</option>
                ))}
            </select>
          </label>
          <label className="block text-sm font-bold">
            Date and time
            <input
              className={field + " mt-1"}
              type="datetime-local"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              min={new Date().toISOString().slice(0, 16)}
            />
          </label>
          <label className="block text-sm font-bold">
            Venue or online location
            <input
              className={field + " mt-1"}
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              maxLength={120}
              required
              placeholder="Venue / online"
            />
          </label>
          <label className="block text-sm font-bold">
            Ticket price label
            <input
              className={field + " mt-1"}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              maxLength={40}
              placeholder="Free or KSh 500"
            />
          </label>
          <label className="block text-sm font-bold">
            Capacity (optional)
            <input
              className={field + " mt-1"}
              type="number"
              min={1}
              max={100000}
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              placeholder="100"
            />
          </label>
          <label className="block text-sm font-bold">
            Description
            <textarea
              className={field + " mt-1"}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={500}
              placeholder="What should attendees know?"
            />
          </label>
          <button
            type="submit"
            className="min-h-11 rounded-xl bg-amber-600 px-4 font-bold text-white"
          >
            Save event listing
          </button>
          <p className="text-xs text-muted-foreground">
            This saves a private listing on this device only; it does not publish it to other users
            or sell tickets.
          </p>
        </form>
      )}
      {tab === "calendar" && (
        <div className="space-y-3">
          <h2 className="text-lg font-extrabold">My calendar</h2>
          <form
            onSubmit={addPersonal}
            className="space-y-3 rounded-xl border border-border bg-card p-4"
          >
            <h3 className="font-bold">Create a personal event</h3>
            <input
              className={field}
              value={personalTitle}
              onChange={(e) => setPersonalTitle(e.target.value)}
              maxLength={100}
              required
              placeholder="e.g. School meeting"
            />
            <input
              className={field}
              type="datetime-local"
              value={personalDate}
              onChange={(e) => setPersonalDate(e.target.value)}
              required
            />
            <input
              className={field}
              value={personalDetails}
              onChange={(e) => setPersonalDetails(e.target.value)}
              maxLength={240}
              placeholder="Location or reminder notes (optional)"
            />
            <button
              className="min-h-11 rounded-xl bg-amber-600 px-4 font-bold text-white"
              type="submit"
            >
              Save to my calendar
            </button>
          </form>
          <div className="space-y-2">
            {state.personal.map((item) => (
              <article key={item.id} className="rounded-xl border border-border bg-card p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <b>{item.title}</b>
                  <button
                    type="button"
                    onClick={() => exportCalendar(item)}
                    className="rounded-full border border-border px-3 py-2 text-xs font-bold"
                  >
                    Add to phone calendar
                  </button>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {new Date(item.date).toLocaleString()}
                </p>
                <p className="mt-1 text-sm">{item.details}</p>
                <button
                  type="button"
                  onClick={() =>
                    persist({ ...state, personal: state.personal.filter((x) => x.id !== item.id) })
                  }
                  className="mt-2 text-xs font-bold text-destructive underline"
                >
                  Delete
                </button>
              </article>
            ))}
            {state.personal.length === 0 && (
              <p className="text-sm text-muted-foreground">No personal events yet.</p>
            )}
          </div>
        </div>
      )}
      <div className="rounded-xl border border-border bg-card p-4">
        <h3 className="font-extrabold">Event and ticket safety</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          <li>Confirm the organiser, date and venue using official sources.</li>
          <li>Ask a parent, guardian or trusted adult before attending or buying tickets.</li>
          <li>Never share passwords or one-time codes with ticket sellers.</li>
          <li>Be cautious of unofficial sellers and pressure to pay quickly.</li>
          <li>Plan safe transport and avoid attending unfamiliar events alone.</li>
        </ul>
      </div>
    </section>
  );
}

type MusicTrack = {
  id: string;
  title: string;
  artist: string;
  video: string;
  country: "Kenya" | "Tanzania" | "Global";
};
type MusicPlaylist = { id: string; name: string; tracks: MusicTrack[] };

const musicCatalogue: MusicTrack[] = [
  {
    id: "prototype",
    title: "Prototype",
    artist: "Khaligraph Jones",
    video: "Y9cywUDHk7g",
    country: "Kenya",
  },
  {
    id: "zoza",
    title: "ZOZA (NIKIFIKA 18)",
    artist: "Morgan Bahati",
    video: "fRw5yyFMnXg",
    country: "Kenya",
  },
  {
    id: "tumeachana",
    title: "Tumeachana",
    artist: "Ibraah",
    video: "MoNymohcDmg",
    country: "Tanzania",
  },
  {
    id: "ill-be-okay",
    title: "I'll Be Okay",
    artist: "Bien",
    video: "_POKM8PhWrA",
    country: "Kenya",
  },
  {
    id: "housewife",
    title: "Housewife",
    artist: "Tate McRae",
    video: "DPEodkHzH-s",
    country: "Global",
  },
  {
    id: "bby-wow",
    title: "BbY WOW",
    artist: "KAROL G, Judeline & rusowsky",
    video: "ckPbVDXw9Gc",
    country: "Global",
  },
  {
    id: "mvua-ya-baraka",
    title: "Mvua Ya Baraka",
    artist: "Zuchu ft Diamond Platnumz",
    video: "Dy09mWiYsB0",
    country: "Tanzania",
  },
  {
    id: "stop-the-wedding",
    title: "Stop The Wedding!",
    artist: "Ashe",
    video: "DLV8FpyxZPQ",
    country: "Global",
  },
  {
    id: "dai-dai",
    title: "Dai Dai",
    artist: "Shakira & Burna Boy",
    video: "fcnDmrtj6Sk",
    country: "Global",
  },
  {
    id: "choosin-texas",
    title: "Choosin' Texas",
    artist: "Ella Langley",
    video: "nUsrYVxrDwI",
    country: "Global",
  },
  {
    id: "guzarish",
    title: "Guzarish",
    artist: "Satinder Sartaaj",
    video: "CEbB9kdu8ng",
    country: "Global",
  },
  {
    id: "ordinary",
    title: "Ordinary",
    artist: "Alex Warren",
    video: "u2ah9tWTkmk",
    country: "Global",
  },
  { id: "calm-down", title: "Calm Down", artist: "Rema", video: "CQLsdm1ZYAw", country: "Global" },
  {
    id: "jeje",
    title: "Jeje",
    artist: "Diamond Platnumz",
    video: "g5rFro4XdZ0",
    country: "Tanzania",
  },
];

function MusicWorkspace() {
  const { userId } = Route.useRouteContext();
  return (
    <div className="space-y-5">
      <MusicUploadStudio userId={userId} />
      <MusicCenter />
    </div>
  );
}

function MusicCenter() {
  const { userId } = Route.useRouteContext();
  const storageKey = "atfun_music_v1_" + userId;
  const apiKeyStorage = "atfun_youtube_data_api_key_v1_" + userId;
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("All");
  const [apiKey, setApiKey] = useState("");
  const [apiKeyDraft, setApiKeyDraft] = useState("");
  const [searchResults, setSearchResults] = useState<MusicTrack[]>([]);
  const [searchStatus, setSearchStatus] = useState(
    "Connect YouTube search with your API key to search the worldwide music catalogue.",
  );
  const [searching, setSearching] = useState(false);
  const [nextPage, setNextPage] = useState("");
  const [current, setCurrent] = useState<MusicTrack | null>(null);
  const [queue, setQueue] = useState<MusicTrack[]>([]);
  const [queueIndex, setQueueIndex] = useState(-1);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<"Off" | "All" | "One">("Off");
  const [playlists, setPlaylists] = useState<MusicPlaylist[]>([]);
  const [playlistName, setPlaylistName] = useState("");
  const [selectedPlaylist, setSelectedPlaylist] = useState("");
  const [liked, setLiked] = useState<string[]>([]);
  const [localAudioUrl, setLocalAudioUrl] = useState("");
  const [localAudioName, setLocalAudioName] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(storageKey) || "{}");
      setPlaylists(Array.isArray(saved.playlists) ? saved.playlists : []);
      setLiked(Array.isArray(saved.liked) ? saved.liked : []);
      const key = window.localStorage.getItem(apiKeyStorage) || "";
      setApiKey(key);
      setApiKeyDraft(key);
    } catch {
      toast.error("Music preferences could not be loaded from this device.");
    } finally {
      setLoaded(true);
    }
  }, [storageKey, apiKeyStorage]);

  function persist(nextPlaylists: MusicPlaylist[], nextLiked: string[]) {
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({ playlists: nextPlaylists, liked: nextLiked }),
      );
      setPlaylists(nextPlaylists);
      setLiked(nextLiked);
      return true;
    } catch {
      toast.error("Could not save music playlists on this device.");
      return false;
    }
  }

  const catalogue = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    return musicCatalogue.filter(
      (track) =>
        (country === "All" || track.country === country) &&
        (track.title + " " + track.artist + " " + track.country).toLocaleLowerCase().includes(q),
    );
  }, [query, country]);

  function playTrack(track: MusicTrack) {
    setCurrent(track);
    const index = queue.findIndex((item) => item.id === track.id);
    if (index >= 0) setQueueIndex(index);
  }

  function addToQueue(track: MusicTrack) {
    setQueue((old) => [...old, track]);
    toast.success("Added to Up Next.");
  }

  function playQueue(index: number) {
    if (!queue.length) return;
    const safeIndex = Math.max(0, Math.min(index, queue.length - 1));
    const track = queue[safeIndex];
    if (!track) return;
    setQueueIndex(safeIndex);
    setCurrent(track);
  }

  function nextTrack() {
    if (repeat === "One" && current) {
      setCurrent({ ...current });
      return;
    }
    if (!queue.length) {
      toast.message("Your Up Next queue is empty.");
      return;
    }
    if (shuffle && queue.length > 1) {
      const choices = queue.map((_, index) => index).filter((index) => index !== queueIndex);
      const choice = choices[Math.floor(Math.random() * choices.length)];
      if (choice !== undefined) playQueue(choice);
      return;
    }
    const next = queueIndex + 1;
    if (next < queue.length) playQueue(next);
    else if (repeat === "All") playQueue(0);
    else toast.message("You have reached the end of your queue.");
  }

  function previousTrack() {
    if (queue.length) playQueue(queueIndex > 0 ? queueIndex - 1 : queue.length - 1);
  }

  function createPlaylist() {
    const name = playlistName.trim().slice(0, 40);
    if (!name) {
      toast.error("Enter a playlist name.");
      return;
    }
    if (playlists.length >= 50) {
      toast.error("You can create up to 50 playlists.");
      return;
    }
    if (playlists.some((item) => item.name.toLowerCase() === name.toLowerCase())) {
      toast.error("A playlist with that name already exists.");
      return;
    }
    const next = [...playlists, { id: "playlist_" + Date.now(), name, tracks: [] }];
    if (persist(next, liked)) {
      setPlaylistName("");
      toast.success("Playlist created.");
    }
  }

  function saveToPlaylist(track: MusicTrack) {
    if (!selectedPlaylist) {
      toast.error("Choose a playlist first.");
      return;
    }
    const next = playlists.map((playlist) =>
      playlist.id === selectedPlaylist
        ? {
            ...playlist,
            tracks: playlist.tracks.some((item) => item.id === track.id)
              ? playlist.tracks
              : [...playlist.tracks, track],
          }
        : playlist,
    );
    if (persist(next, liked)) toast.success("Song saved to playlist.");
  }

  function toggleLike(track: MusicTrack) {
    const next = liked.includes(track.id)
      ? liked.filter((id) => id !== track.id)
      : [...liked, track.id];
    persist(playlists, next);
  }

  function deletePlaylist(id: string) {
    if (!window.confirm("Delete this playlist?")) return;
    persist(
      playlists.filter((playlist) => playlist.id !== id),
      liked,
    );
    if (selectedPlaylist === id) setSelectedPlaylist("");
  }

  async function searchYouTube(pageToken = "") {
    const cleanQuery = query.trim();
    if (!cleanQuery) return toast.error("Enter a song, artist or music video to search.");
    if (!apiKey)
      return setSearchStatus("Add and save a YouTube Data API key below before searching.");
    setSearching(true);
    setSearchStatus("Searching YouTube worldwide…");
    try {
      const params = new URLSearchParams({
        part: "snippet",
        q: cleanQuery,
        type: "video",
        videoEmbeddable: "true",
        maxResults: "25",
        order: "relevance",
        key: apiKey,
      });
      if (pageToken) params.set("pageToken", pageToken);
      const response = await fetch(
        "https://www.googleapis.com/youtube/v3/search?" + params.toString(),
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data?.error?.message || "YouTube search request failed.");
      const results: MusicTrack[] = (data.items || [])
        .filter((item: any) => item.id?.videoId)
        .map((item: any) => ({
          id: "youtube_" + item.id.videoId,
          title: item.snippet?.title || "Untitled video",
          artist: item.snippet?.channelTitle || "YouTube creator",
          video: item.id.videoId,
          country: "Global" as const,
        }));
      setSearchResults((old) => (pageToken ? [...old, ...results] : results));
      setNextPage(data.nextPageToken || "");
      setSearchStatus(
        results.length
          ? results.length +
              " results loaded. Availability and embedding depend on each rights holder."
          : "No embeddable results found. Try another search.",
      );
    } catch (error) {
      setSearchStatus(
        "YouTube search failed: " +
          (error instanceof Error
            ? error.message
            : "Check the API key, API activation, restrictions and quota."),
      );
    } finally {
      setSearching(false);
    }
  }

  function saveApiKey() {
    const clean = apiKeyDraft.trim();
    try {
      if (clean) window.localStorage.setItem(apiKeyStorage, clean);
      else window.localStorage.removeItem(apiKeyStorage);
      setApiKey(clean);
      setSearchResults([]);
      setSearchStatus(clean ? "YouTube API key saved on this device." : "YouTube API key cleared.");
      toast.success(clean ? "YouTube search key saved." : "YouTube search key cleared.");
    } catch {
      toast.error("Could not save the API key on this device.");
    }
  }

  function trackCard(track: MusicTrack, source: string) {
    return (
      <article
        key={source + track.id}
        className="space-y-3 rounded-xl border border-border bg-card p-3"
      >
        <div className="flex items-center gap-3">
          <img
            src={"https://i.ytimg.com/vi/" + encodeURIComponent(track.video) + "/mqdefault.jpg"}
            alt=""
            loading="lazy"
            className="h-20 w-28 shrink-0 rounded-lg bg-muted object-cover"
          />
          <div className="min-w-0 flex-1">
            <h3 className="font-bold">{track.title}</h3>
            <p className="text-sm text-muted-foreground">{track.artist}</p>
            <p className="text-xs text-muted-foreground">{track.country} · YouTube</p>
          </div>
          <button
            type="button"
            aria-label={liked.includes(track.id) ? "Unlike " + track.title : "Like " + track.title}
            onClick={() => toggleLike(track)}
            className="rounded-full border border-border px-3 py-2"
          >
            {liked.includes(track.id) ? "♥" : "♡"}
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => playTrack(track)}
            className="min-h-10 rounded-full bg-primary px-4 text-sm font-bold text-primary-foreground"
          >
            ▶ Play inside ATFUN
          </button>
          <button
            type="button"
            onClick={() => addToQueue(track)}
            className="min-h-10 rounded-full border border-border px-3 text-sm font-semibold"
          >
            ＋ Up Next
          </button>
          <button
            type="button"
            onClick={() => saveToPlaylist(track)}
            disabled={!selectedPlaylist}
            className="min-h-10 rounded-full border border-border px-3 text-sm font-semibold disabled:opacity-40"
          >
            ＋ Playlist
          </button>
          <a
            className="inline-flex min-h-10 items-center px-2 text-sm font-semibold text-primary underline"
            href={"https://www.youtube.com/watch?v=" + encodeURIComponent(track.video)}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open on YouTube ↗
          </a>
        </div>
      </article>
    );
  }

  if (!loaded) return <section className="mx-auto max-w-xl p-4">Loading ATFUN Music…</section>;

  return (
    <section className="mx-auto w-full max-w-xl space-y-5 p-4">
      <div className="flex items-center gap-2">
        <Link
          to="/feed"
          aria-label="Back to ATFUN"
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-border font-bold"
        >
          ←
        </Link>
        <div>
          <h1 className="text-xl font-extrabold">🎵 ATFUN MUSIC</h1>
          <p className="text-xs text-muted-foreground">Search · Discover · Watch and listen</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex aspect-video items-center justify-center bg-black">
          {current ? (
            <iframe
              key={current.video}
              title={current.title + " by " + current.artist}
              src={
                "https://www.youtube-nocookie.com/embed/" +
                encodeURIComponent(current.video) +
                "?autoplay=1&playsinline=1&rel=0"
              }
              className="h-full w-full"
              allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          ) : (
            <p className="px-5 text-center text-sm text-white">
              🎬 Choose a song to start watching or listening.
            </p>
          )}
        </div>
        <div className="space-y-3 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">NOW PLAYING</p>
              <p className="font-bold">{current ? current.title : "Nothing playing"}</p>
              <p className="text-sm text-muted-foreground">
                {current?.artist || "Select a song below"}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={previousTrack}
                className="min-h-10 rounded-full border border-border px-3"
                aria-label="Previous track"
              >
                ⏮
              </button>
              <button
                type="button"
                onClick={nextTrack}
                className="min-h-10 rounded-full border border-border px-3"
                aria-label="Next track"
              >
                ⏭
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShuffle((value) => !value)}
              aria-pressed={shuffle}
              className={
                "rounded-full border px-3 py-2 text-xs font-bold " +
                (shuffle ? "border-primary bg-primary/10" : "border-border")
              }
            >
              Shuffle: {shuffle ? "On" : "Off"}
            </button>
            <button
              type="button"
              onClick={() =>
                setRepeat((value) => (value === "Off" ? "All" : value === "All" ? "One" : "Off"))
              }
              aria-pressed={repeat !== "Off"}
              className="rounded-full border border-border px-3 py-2 text-xs font-bold"
            >
              Repeat: {repeat}
            </button>
            <button
              type="button"
              onClick={() => {
                setCurrent(null);
                setQueueIndex(-1);
              }}
              className="rounded-full border border-border px-3 py-2 text-xs font-bold"
            >
              Stop
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-extrabold">🌍 Discover music</h2>
          <span className="text-xs text-muted-foreground">Worldwide</span>
        </div>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") void searchYouTube();
          }}
          placeholder="Search any song, artist or music video…"
          className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm"
        />
        <div className="flex flex-wrap gap-2">
          <select
            value={country}
            onChange={(event) => setCountry(event.target.value)}
            className="min-h-10 flex-1 rounded-xl border border-border bg-background px-3 text-sm"
          >
            {["All", "Kenya", "Tanzania", "Global"].map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
          <button
            type="button"
            disabled={searching}
            onClick={() => void searchYouTube()}
            className="min-h-10 rounded-xl bg-primary px-4 font-bold text-primary-foreground disabled:opacity-50"
          >
            {searching ? "Searching…" : "Search YouTube"}
          </button>
        </div>
        <p className="text-xs leading-5 text-muted-foreground" aria-live="polite">
          {searchStatus}
        </p>
        {searchResults.length > 0 && (
          <div className="space-y-3">
            <h3 className="font-bold">Live YouTube results ({searchResults.length})</h3>
            {searchResults.map((track) => trackCard(track, "search"))}
            {nextPage && (
              <button
                type="button"
                disabled={searching}
                onClick={() => void searchYouTube(nextPage)}
                className="min-h-10 w-full rounded-xl border border-border font-bold"
              >
                More results
              </button>
            )}
          </div>
        )}
      </div>

      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        <h2 className="font-extrabold">YouTube search connection</h2>
        <p className="text-sm leading-5 text-muted-foreground">
          To search the worldwide YouTube catalogue, create a YouTube Data API v3 key in Google
          Cloud Console, enable the API and restrict the key to your ATFUN website domain. The key
          is stored only in this signed-in account's browser storage on this device.
        </p>
        <input
          type="password"
          autoComplete="off"
          value={apiKeyDraft}
          onChange={(event) => setApiKeyDraft(event.target.value)}
          placeholder="Paste YouTube Data API key"
          className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm"
        />
        <div className="flex gap-2">
          <button
            type="button"
            onClick={saveApiKey}
            className="min-h-10 rounded-xl bg-primary px-4 font-bold text-primary-foreground"
          >
            Save key
          </button>
          <button
            type="button"
            onClick={() => {
              setApiKeyDraft("");
              setApiKey("");
              setSearchResults([]);
              try {
                window.localStorage.removeItem(apiKeyStorage);
              } catch {
                toast.error("Could not clear the key.");
              }
              setSearchStatus("YouTube search key cleared.");
            }}
            className="min-h-10 rounded-xl border border-border px-4 font-bold"
          >
            Clear
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold">🎶 Music catalogue</h2>
          <span className="text-xs text-muted-foreground">{catalogue.length} songs</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {["All", "Kenya", "Tanzania", "Global"].map((value) => (
            <button
              type="button"
              key={value}
              onClick={() => setCountry(value)}
              aria-pressed={country === value}
              className={
                "rounded-full border px-3 py-2 text-xs font-bold " +
                (country === value ? "border-primary bg-primary/10" : "border-border")
              }
            >
              {value}
            </button>
          ))}
        </div>
        {catalogue.length ? (
          <div className="space-y-3">{catalogue.map((track) => trackCard(track, "catalogue"))}</div>
        ) : (
          <p className="rounded-xl border border-border p-4 text-sm text-muted-foreground">
            No songs match this search and country. Try another term.
          </p>
        )}
      </div>

      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-extrabold">▶ Up Next</h2>
          <span className="text-xs text-muted-foreground">{queue.length} songs</span>
        </div>
        {queue.length ? (
          queue.map((track, index) => (
            <div
              key={index + track.id}
              className="flex items-center justify-between gap-2 border-t border-border py-2"
            >
              <button
                type="button"
                onClick={() => playQueue(index)}
                className="min-w-0 flex-1 text-left text-sm"
              >
                <span className="font-bold">
                  {index === queueIndex ? "▶ " : ""}
                  {track.title}
                </span>
                <span className="block text-xs text-muted-foreground">{track.artist}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setQueue((old) => old.filter((_, i) => i !== index));
                  if (index < queueIndex) setQueueIndex((old) => old - 1);
                  else if (index === queueIndex) setQueueIndex(-1);
                }}
                className="rounded-full border border-border px-3 py-2 text-xs"
              >
                Remove
              </button>
            </div>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">
            Add songs from the catalogue to build your listening queue.
          </p>
        )}
        <button
          type="button"
          onClick={() => {
            setQueue([]);
            setQueueIndex(-1);
          }}
          disabled={!queue.length}
          className="min-h-9 rounded-full border border-border px-3 text-xs font-bold disabled:opacity-40"
        >
          Clear queue
        </button>
      </div>

      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        <h2 className="font-extrabold">🎶 My Playlists</h2>
        <div className="flex gap-2">
          <input
            value={playlistName}
            onChange={(event) => setPlaylistName(event.target.value)}
            maxLength={40}
            placeholder="New playlist name"
            className="min-h-10 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-sm"
          />
          <button
            type="button"
            onClick={createPlaylist}
            className="rounded-xl bg-primary px-3 text-sm font-bold text-primary-foreground"
          >
            ＋ Create
          </button>
        </div>
        <label className="block text-xs font-bold" htmlFor="music-playlist-select">
          Choose playlist to save songs
        </label>
        <select
          id="music-playlist-select"
          value={selectedPlaylist}
          onChange={(event) => setSelectedPlaylist(event.target.value)}
          className="min-h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"
        >
          <option value="">Select playlist</option>
          {playlists.map((playlist) => (
            <option key={playlist.id} value={playlist.id}>
              {playlist.name}
            </option>
          ))}
        </select>
        {playlists.length ? (
          playlists.map((playlist) => (
            <article key={playlist.id} className="space-y-2 border-t border-border pt-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold">{playlist.name}</h3>
                  <p className="text-xs text-muted-foreground">{playlist.tracks.length} songs</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={!playlist.tracks.length}
                    onClick={() => {
                      setQueue(playlist.tracks);
                      setQueueIndex(0);
                      setCurrent(playlist.tracks[0] || null);
                    }}
                    className="rounded-full border border-border px-3 py-2 text-xs font-bold disabled:opacity-40"
                  >
                    ▶ Play
                  </button>
                  <button
                    type="button"
                    onClick={() => deletePlaylist(playlist.id)}
                    className="rounded-full border border-border px-3 py-2 text-xs font-bold"
                  >
                    Delete
                  </button>
                </div>
              </div>
              {playlist.tracks.map((track) => (
                <button
                  type="button"
                  key={track.id}
                  onClick={() => playTrack(track)}
                  className="block w-full text-left text-sm text-muted-foreground"
                >
                  ♪ {track.title} — {track.artist}
                </button>
              ))}
            </article>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">
            Create a playlist, then add songs from the catalogue.
          </p>
        )}
      </div>

      <div className="space-y-2 rounded-xl border border-border bg-card p-4">
        <h2 className="font-extrabold">Your liked songs ({liked.length})</h2>
        {liked.length ? (
          liked.map((id) => {
            const track = musicCatalogue.find((item) => item.id === id);
            return track ? (
              <button
                type="button"
                key={id}
                onClick={() => playTrack(track)}
                className="block w-full text-left text-sm"
              >
                ♥ {track.title} — {track.artist}
              </button>
            ) : (
              <p key={id} className="text-xs text-muted-foreground">
                {id}
              </p>
            );
          })
        ) : (
          <p className="text-sm text-muted-foreground">Tap the heart on a song to save it here.</p>
        )}
      </div>

      <div className="space-y-2 rounded-xl border border-border bg-card p-4">
        <h2 className="font-extrabold">Play audio from your device</h2>
        <p className="text-sm text-muted-foreground">
          Choose an audio file stored on your phone. It is played locally and is not uploaded to
          ATFUN.
        </p>
        <input
          type="file"
          accept="audio/*"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            if (localAudioUrl) URL.revokeObjectURL(localAudioUrl);
            setLocalAudioUrl(URL.createObjectURL(file));
            setLocalAudioName(file.name);
          }}
          className="block w-full text-sm"
        />
        {localAudioUrl && (
          <div className="space-y-2">
            <p className="text-sm font-semibold">{localAudioName}</p>
            <audio controls src={localAudioUrl} className="w-full" />
          </div>
        )}
      </div>

      <p className="text-xs leading-5 text-muted-foreground">
        Music videos and search results are provided by YouTube. Playback may be unavailable where a
        rights holder blocks embedding, a video is removed, or a network or regional restriction
        applies. ATFUN does not host or download copyrighted music.
      </p>
    </section>
  );
}

type NewsSource = {
  name: string;
  region: string;
  category: string;
  url: string;
  description: string;
};
const newsSources: NewsSource[] = [
  {
    name: "BBC News",
    region: "Global",
    category: "World",
    url: "https://www.bbc.com/news",
    description: "International reporting and analysis.",
  },
  {
    name: "Reuters",
    region: "Global",
    category: "World",
    url: "https://www.reuters.com/world/",
    description: "Global news and independent reporting.",
  },
  {
    name: "Associated Press",
    region: "Global",
    category: "World",
    url: "https://apnews.com/",
    description: "Breaking news from around the world.",
  },
  {
    name: "Al Jazeera",
    region: "Global",
    category: "World",
    url: "https://www.aljazeera.com/news/",
    description: "International news and current affairs.",
  },
  {
    name: "France 24",
    region: "Global",
    category: "World",
    url: "https://www.france24.com/en/",
    description: "International news in English.",
  },
  {
    name: "DW News",
    region: "Global",
    category: "World",
    url: "https://www.dw.com/en/top-stories/s-9097",
    description: "German and international perspectives.",
  },
  {
    name: "Citizen Digital",
    region: "Kenya",
    category: "Kenya",
    url: "https://www.citizen.digital/",
    description: "Kenyan news, politics and current affairs.",
  },
  {
    name: "Nation Africa",
    region: "Kenya",
    category: "Kenya",
    url: "https://nation.africa/kenya",
    description: "Kenya and regional reporting.",
  },
  {
    name: "The Standard",
    region: "Kenya",
    category: "Kenya",
    url: "https://www.standardmedia.co.ke/",
    description: "Kenyan news and analysis.",
  },
  {
    name: "KBC Digital",
    region: "Kenya",
    category: "Kenya",
    url: "https://www.kbc.co.ke/",
    description: "Kenyan public broadcaster news.",
  },
  {
    name: "The EastAfrican",
    region: "East Africa",
    category: "Africa",
    url: "https://www.theeastafrican.co.ke/",
    description: "East African regional affairs.",
  },
  {
    name: "Africanews",
    region: "Africa",
    category: "Africa",
    url: "https://www.africanews.com/",
    description: "News from across the African continent.",
  },
  {
    name: "The Guardian",
    region: "Global",
    category: "Business",
    url: "https://www.theguardian.com/business",
    description: "Business, economy and markets.",
  },
  {
    name: "TechCrunch",
    region: "Global",
    category: "Technology",
    url: "https://techcrunch.com/",
    description: "Technology, startups and innovation.",
  },
  {
    name: "BBC Sport",
    region: "Global",
    category: "Sports",
    url: "https://www.bbc.com/sport",
    description: "International sports coverage.",
  },
  {
    name: "WHO News",
    region: "Global",
    category: "Health",
    url: "https://www.who.int/news",
    description: "Official global public-health updates.",
  },
];

type SavedNewsSearch = { id: string; query: string; category: string; createdAt: number };
function NewsUpdatesCenter() {
  const { userId } = Route.useRouteContext();
  const storageKey = "atfun_news_v1_" + userId;
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [region, setRegion] = useState("All");
  const [savedSources, setSavedSources] = useState<string[]>([]);
  const [savedSearches, setSavedSearches] = useState<SavedNewsSearch[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(storageKey) || "{}");
      setSavedSources(Array.isArray(saved.sources) ? saved.sources : []);
      setSavedSearches(Array.isArray(saved.searches) ? saved.searches : []);
    } catch {
      toast.error("Your saved news preferences could not be loaded.");
    } finally {
      setLoaded(true);
    }
  }, [storageKey]);

  function persist(nextSources: string[], nextSearches: SavedNewsSearch[]) {
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({ sources: nextSources, searches: nextSearches }),
      );
      setSavedSources(nextSources);
      setSavedSearches(nextSearches);
      return true;
    } catch {
      toast.error("Could not save your news preferences on this device.");
      return false;
    }
  }

  const visibleSources = useMemo(
    () =>
      newsSources.filter(
        (source) =>
          (category === "All" || source.category === category) &&
          (region === "All" || source.region === region) &&
          (source.name + " " + source.description + " " + source.category + " " + source.region)
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
      ),
    [category, region, query],
  );

  function openNewsSearch(term = query, selectedCategory = category) {
    const clean = term.trim();
    const searchTerm = [clean, selectedCategory === "All" ? "" : selectedCategory, "news"]
      .filter(Boolean)
      .join(" ");
    const url = "https://news.google.com/search?q=" + encodeURIComponent(searchTerm);
    window.open(url, "_blank", "noopener,noreferrer");
  }

  function saveSearch() {
    const clean = query.trim();
    if (!clean) {
      toast.error("Enter a topic, event or keyword first.");
      return;
    }
    const next = [
      { id: "news_" + Date.now(), query: clean, category, createdAt: Date.now() },
      ...savedSearches.filter((item) => item.query.toLowerCase() !== clean.toLowerCase()),
    ].slice(0, 30);
    if (persist(savedSources, next)) toast.success("News topic saved on this device.");
  }

  function toggleSource(name: string) {
    const next = savedSources.includes(name)
      ? savedSources.filter((item) => item !== name)
      : [...savedSources, name];
    persist(next, savedSearches);
  }

  if (!loaded) return <section className="mx-auto max-w-xl p-4">Loading News Updates…</section>;

  return (
    <section className="mx-auto w-full max-w-xl space-y-5 p-4">
      <div className="flex items-center gap-2">
        <Link
          to="/feed"
          aria-label="Back to ATFUN"
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-border font-bold"
        >
          ←
        </Link>
        <div>
          <h1 className="text-xl font-extrabold">📰 NEWS UPDATES</h1>
          <p className="text-xs text-muted-foreground">Kenya · Africa · World</p>
        </div>
      </div>

      <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
        <h2 className="font-extrabold">Search the latest news</h2>
        <p className="text-sm text-muted-foreground">
          Search current headlines from news publishers worldwide. Results open in Google News so
          you can read the original reporting.
        </p>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") openNewsSearch();
          }}
          placeholder="Search breaking news, politics, business…"
          className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm"
        />
        <div className="flex flex-wrap gap-2">
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            aria-label="News category"
            className="min-h-10 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-sm"
          >
            {["All", "Kenya", "Africa", "World", "Business", "Technology", "Sports", "Health"].map(
              (item) => (
                <option key={item}>{item}</option>
              ),
            )}
          </select>
          <button
            type="button"
            onClick={() => openNewsSearch()}
            className="min-h-10 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground"
          >
            Search news ↗
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {["Kenya politics", "Kisumu", "East Africa", "World economy", "Technology", "Sports"].map(
            (term) => (
              <button
                type="button"
                key={term}
                onClick={() => {
                  setQuery(term);
                  openNewsSearch(term, "All");
                }}
                className="rounded-full border border-border px-3 py-2 text-xs font-semibold"
              >
                {term}
              </button>
            ),
          )}
        </div>
        <button
          type="button"
          onClick={saveSearch}
          disabled={!query.trim()}
          className="min-h-10 rounded-xl border border-border px-4 text-sm font-bold disabled:opacity-40"
        >
          ☆ Save this topic
        </button>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold">Trusted news sources</h2>
          <span className="text-xs text-muted-foreground">{visibleSources.length} sources</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {["All", "Kenya", "East Africa", "Africa", "Global"].map((item) => (
            <button
              type="button"
              key={item}
              onClick={() => setRegion(item)}
              aria-pressed={region === item}
              className={
                "rounded-full border px-3 py-2 text-xs font-bold " +
                (region === item ? "border-primary bg-primary/10" : "border-border")
              }
            >
              {item}
            </button>
          ))}
        </div>
        {visibleSources.length ? (
          visibleSources.map((source) => (
            <article
              key={source.name}
              className="flex items-start gap-3 rounded-xl border border-border bg-card p-3"
            >
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-muted text-xl">
                📰
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-bold">{source.name}</h3>
                <p className="text-xs text-muted-foreground">
                  {source.region} · {source.category}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">{source.description}</p>
                <div className="mt-2 flex flex-wrap gap-3">
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-bold text-primary underline"
                  >
                    Visit source ↗
                  </a>
                  <button
                    type="button"
                    onClick={() => toggleSource(source.name)}
                    className="text-sm font-semibold"
                  >
                    {savedSources.includes(source.name) ? "★ Saved" : "☆ Save source"}
                  </button>
                </div>
              </div>
            </article>
          ))
        ) : (
          <p className="rounded-xl border border-border p-4 text-sm text-muted-foreground">
            No sources match those filters.
          </p>
        )}
      </div>

      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        <h2 className="font-extrabold">My saved news sources ({savedSources.length})</h2>
        {savedSources.length ? (
          savedSources.map((name) => {
            const source = newsSources.find((item) => item.name === name);
            return source ? (
              <div
                key={name}
                className="flex items-center justify-between gap-2 border-t border-border py-2"
              >
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-semibold text-primary underline"
                >
                  {name} ↗
                </a>
                <button
                  type="button"
                  onClick={() => toggleSource(name)}
                  className="rounded-full border border-border px-3 py-1 text-xs"
                >
                  Remove
                </button>
              </div>
            ) : null;
          })
        ) : (
          <p className="text-sm text-muted-foreground">
            Save publishers you trust to find them here.
          </p>
        )}
      </div>

      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        <h2 className="font-extrabold">Saved topics ({savedSearches.length})</h2>
        {savedSearches.length ? (
          savedSearches.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 border-t border-border py-2"
            >
              <button
                type="button"
                onClick={() => openNewsSearch(item.query, item.category)}
                className="min-w-0 flex-1 text-left text-sm font-semibold text-primary underline"
              >
                {item.query} · {item.category} ↗
              </button>
              <button
                type="button"
                onClick={() =>
                  persist(
                    savedSources,
                    savedSearches.filter((saved) => saved.id !== item.id),
                  )
                }
                aria-label={"Delete saved topic " + item.query}
                className="rounded-full border border-border px-3 py-1 text-xs"
              >
                Delete
              </button>
            </div>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">
            Save a search topic to revisit it quickly. Saved topics do not send background
            notifications.
          </p>
        )}
      </div>

      <div className="rounded-xl border border-border bg-muted/40 p-4">
        <h2 className="font-bold">News and information safety</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-5 text-muted-foreground">
          <li>Check the publication date and read beyond the headline.</li>
          <li>Compare important claims with more than one reputable source.</li>
          <li>Look for the original report before sharing screenshots or forwarded messages.</li>
          <li>Be cautious of sensational claims, manipulated media and requests for money.</li>
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">
          ATFUN links to independent publishers and does not endorse every article. Live headline
          feeds, push alerts and editorial verification require a connected news service; saved
          sources and topics are stored locally on this device.
        </p>
      </div>
    </section>
  );
}

type QuranSurah = {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: string;
};
type QuranAyah = { numberInSurah: number; text: string };
type QuranNoteState = { bookmarks: string[]; notes: Record<string, string>; completed: number[] };

function QuranCenter() {
  const { userId } = Route.useRouteContext();
  const storageKey = "atfun_quran_v1_" + userId;
  const [surahs, setSurahs] = useState<QuranSurah[]>([]);
  const [selected, setSelected] = useState(1);
  const [arabic, setArabic] = useState<QuranAyah[]>([]);
  const [translation, setTranslation] = useState<QuranAyah[]>([]);
  const [surahQuery, setSurahQuery] = useState("");
  const [tab, setTab] = useState("read");
  const [state, setState] = useState<QuranNoteState>({ bookmarks: [], notes: {}, completed: [] });
  const [noteDraft, setNoteDraft] = useState("");
  const [loadingList, setLoadingList] = useState(true);
  const [loadingSurah, setLoadingSurah] = useState(false);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(storageKey) || "{}");
      setState({
        bookmarks: Array.isArray(saved.bookmarks) ? saved.bookmarks : [],
        notes: saved.notes && typeof saved.notes === "object" ? saved.notes : {},
        completed: Array.isArray(saved.completed) ? saved.completed : [],
      });
    } catch {
      toast.error("Saved Quran study data could not be loaded.");
    } finally {
      setLoaded(true);
    }
  }, [storageKey]);

  useEffect(() => {
    let active = true;
    async function loadSurahList() {
      setLoadingList(true);
      setError("");
      try {
        const response = await fetch("https://api.alquran.cloud/v1/surah");
        if (!response.ok) throw new Error("The Quran catalogue is currently unavailable.");
        const data = await response.json();
        if (data.code !== 200 || !Array.isArray(data.data))
          throw new Error("The Quran catalogue returned an unexpected response.");
        if (active) setSurahs(data.data);
      } catch (e) {
        if (active)
          setError(e instanceof Error ? e.message : "Could not connect to the Quran text service.");
      } finally {
        if (active) setLoadingList(false);
      }
    }
    void loadSurahList();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadSelectedSurah() {
      setLoadingSurah(true);
      setError("");
      setArabic([]);
      setTranslation([]);
      try {
        const response = await fetch(
          "https://api.alquran.cloud/v1/surah/" + selected + "/editions/quran-uthmani,en.sahih",
        );
        if (!response.ok) throw new Error("Could not load this Surah. Please try again.");
        const data = await response.json();
        if (data.code !== 200 || !Array.isArray(data.data) || data.data.length < 2)
          throw new Error("The Quran text service returned incomplete data.");
        if (active) {
          setArabic(data.data[0].ayahs || []);
          setTranslation(data.data[1].ayahs || []);
          setNoteDraft(state.notes[String(selected)] || "");
        }
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "Could not load this Surah.");
      } finally {
        if (active) setLoadingSurah(false);
      }
    }
    void loadSelectedSurah();
    return () => {
      active = false;
    };
  }, [selected, state.notes]);

  function persist(next: QuranNoteState) {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
      setState(next);
      return true;
    } catch {
      toast.error("Could not save Quran study data on this device.");
      return false;
    }
  }

  const current = surahs.find((surah) => surah.number === selected);
  const filteredSurahs = useMemo(
    () =>
      surahs.filter((surah) =>
        (
          surah.englishName +
          " " +
          surah.name +
          " " +
          surah.englishNameTranslation +
          " " +
          surah.number
        )
          .toLowerCase()
          .includes(surahQuery.trim().toLowerCase()),
      ),
    [surahs, surahQuery],
  );

  function toggleBookmark(number: number) {
    const key = String(number);
    persist({
      ...state,
      bookmarks: state.bookmarks.includes(key)
        ? state.bookmarks.filter((x) => x !== key)
        : [...state.bookmarks, key],
    });
  }
  function saveNote() {
    persist({ ...state, notes: { ...state.notes, [String(selected)]: noteDraft } });
    toast.success("Study note saved on this device.");
  }
  function toggleCompleted(number: number) {
    persist({
      ...state,
      completed: state.completed.includes(number)
        ? state.completed.filter((x) => x !== number)
        : [...state.completed, number],
    });
  }

  if (!loaded || loadingList)
    return <section className="mx-auto max-w-3xl p-4">Loading ATFUN Quran…</section>;
  return (
    <section className="mx-auto w-full max-w-3xl space-y-4 p-4">
      <div className="rounded-2xl bg-gradient-to-br from-emerald-950 via-emerald-800 to-teal-600 p-4 text-white shadow-lg">
        <div className="flex items-center gap-3">
          <Link
            to="/feed"
            aria-label="Back to ATFUN"
            className="rounded-full border border-white/40 px-3 py-2"
          >
            ←
          </Link>
          <span className="text-2xl">📖</span>
          <h1 className="text-xl font-black">ATFUN QURAN</h1>
        </div>
        <p className="mt-2 text-sm text-emerald-100">
          Read the Quran in Arabic with an English translation. Explore all 114 Surahs.
        </p>
        <div className="mt-3 rounded-xl border border-white/20 bg-white/10 p-3 text-xs leading-5">
          Quran text and translations are retrieved from AlQuran Cloud over the internet. English
          translation shown is Sahih International. Translation is an interpretation; consult
          qualified scholars for religious guidance. Bookmarks, notes and reading progress are saved
          only on this device.
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {(
          [
            ["read", "📖 Read"],
            ["saved", "🔖 Bookmarks"],
            ["notes", "📝 Notes"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            aria-pressed={tab === id}
            className={
              "min-h-11 rounded-xl border px-2 py-2 text-xs font-extrabold sm:text-sm " +
              (tab === id
                ? "border-emerald-800 bg-emerald-800 text-white"
                : "border-border bg-card")
            }
          >
            {label}
          </button>
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:bg-red-950/30 dark:text-red-200"
        >
          {error}
          <button
            type="button"
            onClick={() => setSelected((n) => n)}
            className="ml-2 font-bold underline"
          >
            Retry
          </button>
        </div>
      )}

      {tab === "read" && (
        <div className="space-y-4">
          <label className="block text-sm font-bold">
            Find a Surah
            <input
              value={surahQuery}
              onChange={(e) => setSurahQuery(e.target.value)}
              placeholder="Search by name or number…"
              className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-3 text-sm"
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)]">
            <div className="max-h-[480px] space-y-2 overflow-y-auto">
              <h2 className="font-extrabold">114 Surahs</h2>
              {filteredSurahs.map((surah) => (
                <button
                  key={surah.number}
                  type="button"
                  onClick={() => setSelected(surah.number)}
                  className={
                    "w-full rounded-xl border p-3 text-left " +
                    (selected === surah.number
                      ? "border-emerald-700 bg-emerald-50 dark:bg-emerald-950/30"
                      : "border-border bg-card")
                  }
                >
                  <span className="flex items-center justify-between gap-2">
                    <b className="text-sm">
                      {surah.number}. {surah.englishName}
                    </b>
                    <span className="font-arabic text-lg" dir="rtl">
                      {surah.name}
                    </span>
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {surah.englishNameTranslation} · {surah.numberOfAyahs} Ayahs
                  </span>
                </button>
              ))}
              {!filteredSurahs.length && (
                <p className="text-sm text-muted-foreground">No Surahs match that search.</p>
              )}
            </div>
            <article className="space-y-4 rounded-xl border border-border bg-card p-4">
              {current && (
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">
                      Surah {current.number} · {current.revelationType}
                    </p>
                    <h2 className="text-xl font-black">{current.englishName}</h2>
                    <p className="text-sm text-muted-foreground">
                      {current.englishNameTranslation}
                    </p>
                    <p className="mt-1 text-right text-3xl" dir="rtl">
                      {current.name}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleBookmark(current.number)}
                    className="shrink-0 rounded-full border border-border px-3 py-2 text-xs font-bold"
                  >
                    {state.bookmarks.includes(String(current.number)) ? "★ Saved" : "☆ Save"}
                  </button>
                </div>
              )}
              {loadingSurah ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  Loading Arabic text and translation…
                </p>
              ) : (
                <div className="space-y-5">
                  {arabic.map((ayah, index) => (
                    <div key={ayah.numberInSurah} className="space-y-3 border-b border-border pb-4">
                      <div className="flex items-center justify-between">
                        <span className="rounded-full bg-emerald-100 px-2 py-1 text-xs font-bold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-100">
                          {ayah.numberInSurah}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          Ayah {ayah.numberInSurah}
                        </span>
                      </div>
                      <p
                        className="text-right text-2xl leading-[2.1] sm:text-3xl"
                        dir="rtl"
                        lang="ar"
                      >
                        {ayah.text}
                      </p>
                      <p className="text-sm leading-7">
                        {translation[index]?.text || "Translation unavailable."}
                      </p>
                    </div>
                  ))}
                </div>
              )}
              {current && (
                <div className="space-y-3 border-t border-border pt-4">
                  <button
                    type="button"
                    onClick={() => toggleCompleted(current.number)}
                    className={
                      "min-h-11 w-full rounded-xl border px-4 font-bold " +
                      (state.completed.includes(current.number)
                        ? "border-green-700 bg-green-50 text-green-800"
                        : "border-border")
                    }
                  >
                    {state.completed.includes(current.number)
                      ? "✓ Marked as read — undo"
                      : "Mark this Surah as read"}
                  </button>
                  <label className="block text-sm font-bold">
                    Personal reflection / study note
                    <textarea
                      rows={4}
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      placeholder="Write a personal study note…"
                      className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-3 text-sm"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={saveNote}
                    className="min-h-11 rounded-xl bg-emerald-800 px-4 font-bold text-white"
                  >
                    Save study note
                  </button>
                  <div className="flex justify-between gap-2">
                    <button
                      type="button"
                      disabled={selected <= 1}
                      onClick={() => setSelected((n) => n - 1)}
                      className="rounded-full border border-border px-3 py-2 text-sm disabled:opacity-40"
                    >
                      ← Previous Surah
                    </button>
                    <button
                      type="button"
                      disabled={selected >= 114}
                      onClick={() => setSelected((n) => n + 1)}
                      className="rounded-full border border-border px-3 py-2 text-sm disabled:opacity-40"
                    >
                      Next Surah →
                    </button>
                  </div>
                </div>
              )}
            </article>
          </div>
        </div>
      )}

      {tab === "saved" && (
        <div className="space-y-2">
          <h2 className="text-lg font-extrabold">Bookmarked Surahs</h2>
          {state.bookmarks.length ? (
            state.bookmarks.map((id) => {
              const surah = surahs.find((item) => item.number === Number(id));
              return surah ? (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setSelected(surah.number);
                    setTab("read");
                  }}
                  className="w-full rounded-xl border border-border bg-card p-3 text-left"
                >
                  <b>
                    {surah.number}. {surah.englishName}
                  </b>
                  <span className="block text-xs text-muted-foreground">
                    {surah.englishNameTranslation}
                  </span>
                </button>
              ) : null;
            })
          ) : (
            <p className="text-sm text-muted-foreground">
              No bookmarks yet. Save a Surah while reading.
            </p>
          )}
        </div>
      )}

      {tab === "notes" && (
        <div className="space-y-2">
          <h2 className="text-lg font-extrabold">My Quran study notes</h2>
          {Object.entries(state.notes).filter(([, note]) => typeof note === "string" && note.trim())
            .length ? (
            Object.entries(state.notes)
              .filter(([, note]) => typeof note === "string" && note.trim())
              .map(([id, note]) => {
                const surah = surahs.find((item) => item.number === Number(id));
                return (
                  <article key={id} className="rounded-xl border border-border bg-card p-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(Number(id));
                        setTab("read");
                      }}
                      className="font-extrabold text-emerald-700 underline"
                    >
                      {surah ? surah.englishName : "Surah " + id}
                    </button>
                    <p className="mt-2 whitespace-pre-wrap text-sm">{note}</p>
                  </article>
                );
              })
          ) : (
            <p className="text-sm text-muted-foreground">No study notes yet.</p>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-border bg-card p-3">
          <p className="text-xs text-muted-foreground">Surahs completed</p>
          <p className="text-2xl font-black">{state.completed.length} / 114</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-3">
          <p className="text-xs text-muted-foreground">Bookmarked</p>
          <p className="text-2xl font-black">{state.bookmarks.length}</p>
        </div>
      </div>
      <p className="text-xs leading-5 text-muted-foreground">
        Quran text and translation are provided by AlQuran Cloud (api.alquran.cloud). An internet
        connection is required to load the Surah list and verses. ATFUN does not claim this is an
        offline Quran edition.
      </p>
    </section>
  );
}

type VerificationDraft = {
  accountType: string;
  profileUrl: string;
  publicName: string;
  reason: string;
  evidence: string[];
  declaration: boolean;
  updatedAt: number;
};

const verificationEvidence = [
  ["official_site", "Official website or organisation page links to this ATFUN profile"],
  ["public_presence", "Independent public coverage or established professional presence"],
  ["business_records", "Business or organisation registration details are available for review"],
  ["identity_match", "Public-facing name and profile information are consistent"],
  ["authenticity", "Profile is actively used by the person, creator or organisation it represents"],
] as const;

function VerifiedBadgeCenter() {
  const { userId } = Route.useRouteContext();
  const storageKey = "atfun_verified_badge_draft_v1_" + userId;
  const emptyDraft: VerificationDraft = {
    accountType: "Individual / public figure",
    profileUrl: "",
    publicName: "",
    reason: "",
    evidence: [],
    declaration: false,
    updatedAt: Date.now(),
  };
  const [draft, setDraft] = useState<VerificationDraft>(emptyDraft);
  const [loaded, setLoaded] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  useEffect(() => {
    try {
      const parsed = JSON.parse(window.localStorage.getItem(storageKey) || "null");
      if (parsed && typeof parsed === "object") {
        setDraft({
          ...emptyDraft,
          ...parsed,
          evidence: Array.isArray(parsed.evidence)
            ? parsed.evidence.filter((x: string) => verificationEvidence.some(([id]) => id === x))
            : [],
          declaration: parsed.declaration === true,
        });
        setSavedAt(typeof parsed.updatedAt === "number" ? parsed.updatedAt : null);
      }
    } catch {
      toast.error("Your saved verification draft could not be loaded.");
    } finally {
      setLoaded(true);
    }
  }, [storageKey]);

  function update<K extends keyof VerificationDraft>(key: K, value: VerificationDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function saveDraft() {
    if (!draft.publicName.trim()) {
      toast.error("Enter the public name shown on the account.");
      return;
    }
    if (draft.profileUrl.trim() && !/^https:\/\//i.test(draft.profileUrl.trim())) {
      toast.error("Use a public HTTPS profile or website link.");
      return;
    }
    const next = {
      ...draft,
      publicName: draft.publicName.trim(),
      profileUrl: draft.profileUrl.trim(),
      reason: draft.reason.trim(),
      updatedAt: Date.now(),
    };
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
      setDraft(next);
      setSavedAt(next.updatedAt);
      toast.success("Verification application draft saved on this device.");
    } catch {
      toast.error("Could not save the draft. Check available device storage.");
    }
  }

  async function copySummary() {
    const summary = [
      "ATFUN VERIFIED BADGE — APPLICATION PREPARATION DRAFT",
      "Status: Not submitted; saved locally only",
      "Account type: " + draft.accountType,
      "Public name: " + draft.publicName,
      "Profile / official website: " + (draft.profileUrl || "Not supplied"),
      "Reason for verification: " + (draft.reason || "Not supplied"),
      "Evidence checklist: " +
        (draft.evidence
          .map((id) => verificationEvidence.find(([key]) => key === id)?.[1])
          .join("; ") || "None selected"),
      "Declaration: " + (draft.declaration ? "Confirmed" : "Not confirmed"),
      "Saved: " + (savedAt ? new Date(savedAt).toLocaleString() : "Not saved"),
      "This is a preparation copy, not a submitted request or verification decision.",
    ].join("\n");
    try {
      await navigator.clipboard.writeText(summary);
      toast.success("Application summary copied.");
    } catch {
      toast.error("Clipboard access is unavailable. Save the draft and copy its details manually.");
    }
  }

  function clearDraft() {
    try {
      window.localStorage.removeItem(storageKey);
      setDraft(emptyDraft);
      setSavedAt(null);
      toast.success("Local application draft cleared.");
    } catch {
      toast.error("Could not clear the saved draft.");
    }
  }

  if (!loaded)
    return <section className="mx-auto max-w-2xl p-4">Loading verification center…</section>;

  return (
    <section className="mx-auto w-full max-w-2xl space-y-4 p-4">
      <div className="rounded-2xl bg-gradient-to-br from-amber-950 via-yellow-700 to-amber-400 p-4 text-white shadow-lg">
        <div className="flex items-center gap-3">
          <Link
            to="/feed"
            aria-label="Back to ATFUN"
            className="rounded-full border border-white/40 px-3 py-2"
          >
            ←
          </Link>
          <span className="text-2xl">☑️</span>
          <h1 className="text-xl font-black">ATFUN VERIFIED BADGE</h1>
        </div>
        <p className="mt-2 text-sm text-amber-50">
          Learn about verification and prepare an application for your authentic public profile or
          organisation.
        </p>
        <div className="mt-3 rounded-xl border border-white/20 bg-white/10 p-3 text-xs leading-5">
          A badge must be granted only after a genuine review by authorised ATFUN staff. This page
          does not verify an account, issue a badge, collect payment or submit an application to
          ATFUN.
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-4">
        <h2 className="font-extrabold">What verification means</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          A verified badge should indicate that ATFUN has checked that an account represents the
          person, creator, business or organisation it claims to represent. It is not an
          endorsement, guarantee of safety, proof of expertise or a popularity award.
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {[
            "Authentic identity or organisation",
            "Complete and active public profile",
            "Consistent public information",
            "Independent evidence of public presence",
          ].map((item) => (
            <div key={item} className="rounded-lg bg-muted/60 p-3 text-sm font-semibold">
              ✓ {item}
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        <h2 className="text-lg font-extrabold">Prepare your verification application</h2>
        <label className="block text-sm font-bold">
          Account category
          <select
            value={draft.accountType}
            onChange={(e) => update("accountType", e.target.value)}
            className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-3 font-normal"
          >
            <option>Individual / public figure</option>
            <option>Creator / artist / professional</option>
            <option>Business / brand</option>
            <option>Registered organisation / community</option>
          </select>
        </label>
        <label className="block text-sm font-bold">
          Public name displayed on ATFUN
          <input
            maxLength={100}
            value={draft.publicName}
            onChange={(e) => update("publicName", e.target.value)}
            placeholder="Person, business or organisation name"
            className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-3 font-normal"
          />
        </label>
        <label className="block text-sm font-bold">
          ATFUN profile or official website (optional)
          <input
            type="url"
            maxLength={300}
            value={draft.profileUrl}
            onChange={(e) => update("profileUrl", e.target.value)}
            placeholder="https://…"
            className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-3 font-normal"
          />
        </label>
        <label className="block text-sm font-bold">
          Why should this account be verified?
          <textarea
            rows={4}
            maxLength={1200}
            value={draft.reason}
            onChange={(e) => update("reason", e.target.value)}
            placeholder="Describe the public identity, work or organisation this account represents."
            className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-3 font-normal"
          />
        </label>
        <div>
          <h3 className="font-bold">Evidence readiness checklist</h3>
          <p className="mb-2 text-xs text-muted-foreground">
            Select the evidence you can provide through an official secure review process. Do not
            upload or paste identity documents here.
          </p>
          <div className="space-y-2">
            {verificationEvidence.map(([id, label]) => (
              <label
                key={id}
                className="flex items-start gap-3 rounded-lg border border-border p-3 text-sm"
              >
                <input
                  type="checkbox"
                  checked={draft.evidence.includes(id)}
                  onChange={(e) =>
                    update(
                      "evidence",
                      e.target.checked
                        ? [...draft.evidence, id]
                        : draft.evidence.filter((x) => x !== id),
                    )
                  }
                  className="mt-0.5 h-4 w-4 accent-amber-600"
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>
        <label className="flex items-start gap-3 rounded-lg border border-border p-3 text-sm">
          <input
            type="checkbox"
            checked={draft.declaration}
            onChange={(e) => update("declaration", e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-amber-600"
          />
          <span>
            I confirm that the information I have entered is accurate and that I am authorised to
            represent this person, business or organisation.
          </span>
        </label>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={saveDraft}
            className="min-h-11 rounded-xl bg-amber-700 px-4 py-2 font-bold text-white"
          >
            Save application draft
          </button>
          <button
            type="button"
            onClick={copySummary}
            className="min-h-11 rounded-xl border border-border px-4 py-2 font-bold"
          >
            Copy summary
          </button>
        </div>
        {savedAt && (
          <p className="text-xs text-muted-foreground">
            Saved on this device: {new Date(savedAt).toLocaleString()}
          </p>
        )}
        <button
          type="button"
          onClick={clearDraft}
          className="text-sm font-semibold text-destructive underline"
        >
          Clear saved draft
        </button>
      </div>

      <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950 dark:bg-amber-950/30 dark:text-amber-100">
        <h2 className="font-extrabold">Protect your identity</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>
            Never send passwords, PINs, one-time codes or payment details as verification evidence.
          </li>
          <li>
            Do not upload identity cards, passports, certificates or private documents into this
            draft form.
          </li>
          <li>
            ATFUN should provide a secure, privacy-reviewed submission channel and publish its
            review criteria before collecting sensitive evidence or fees.
          </li>
          <li>Beware of people promising a badge in exchange for money or login credentials.</li>
        </ul>
      </div>
      <p className="text-xs leading-5 text-muted-foreground">
        Your draft is stored in this browser on this device only. It is not visible to ATFUN
        reviewers and does not change your account badge. Real applications, secure evidence review,
        application status, appeals and staff decisions still require a protected server-side
        verification workflow.
      </p>
    </section>
  );
}

type WorldCountry = {
  id: string;
  name: string;
  region?: { value?: string };
  incomeLevel?: { value?: string };
};
type WorldIndicatorPoint = { date: string; value: number | null };
type WorldIndicator = {
  id: string;
  label: string;
  unit: string;
  format: "number" | "percent" | "currency" | "years";
  description: string;
};
const worldIndicators: WorldIndicator[] = [
  {
    id: "SP.POP.TOTL",
    label: "Population",
    unit: "people",
    format: "number",
    description: "Total population",
  },
  {
    id: "NY.GDP.MKTP.CD",
    label: "GDP",
    unit: "current US dollars",
    format: "currency",
    description: "Gross domestic product at current prices",
  },
  {
    id: "NY.GDP.MKTP.KD.ZG",
    label: "GDP growth",
    unit: "% annual",
    format: "percent",
    description: "Annual percentage growth of GDP",
  },
  {
    id: "FP.CPI.TOTL.ZG",
    label: "Inflation",
    unit: "% annual",
    format: "percent",
    description: "Consumer price inflation",
  },
  {
    id: "SP.DYN.LE00.IN",
    label: "Life expectancy",
    unit: "years",
    format: "years",
    description: "Life expectancy at birth",
  },
  {
    id: "SL.UEM.TOTL.ZS",
    label: "Unemployment",
    unit: "% of labour force",
    format: "percent",
    description: "Modelled ILO estimate",
  },
  {
    id: "SP.POP.GROW",
    label: "Population growth",
    unit: "% annual",
    format: "percent",
    description: "Annual population growth rate",
  },
  {
    id: "SP.URB.TOTL.IN.ZS",
    label: "Urban population",
    unit: "% of total",
    format: "percent",
    description: "Share of population living in urban areas",
  },
  {
    id: "SP.DYN.TFRT.IN",
    label: "Fertility rate",
    unit: "births per woman",
    format: "years",
    description: "Total fertility rate",
  },
];
const worldNumber = (value: number | null | undefined, format: WorldIndicator["format"]) => {
  if (value === null || value === undefined || !Number.isFinite(value)) return "Not available";
  if (format === "currency")
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      notation: "compact",
      maximumFractionDigits: 2,
    }).format(value);
  if (format === "percent") return value.toFixed(2) + "%";
  if (format === "years") return value.toFixed(1) + " years";
  return new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 }).format(
    value,
  );
};

function WorldDataCenter() {
  const { userId } = Route.useRouteContext();
  const storageKey = "atfun_world_data_v1_" + userId;
  const [countries, setCountries] = useState<WorldCountry[]>([]);
  const [country, setCountry] = useState("KEN");
  const [compareCountry, setCompareCountry] = useState("");
  const [points, setPoints] = useState<Record<string, WorldIndicatorPoint[]>>({});
  const [comparePoints, setComparePoints] = useState<Record<string, WorldIndicatorPoint[]>>({});
  const [favorites, setFavorites] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [yearRange, setYearRange] = useState("2015:2024");
  const [tab, setTab] = useState("overview");
  const [sportsEntries, setSportsEntries] = useState<
    {
      id: string;
      match: string;
      competition: string;
      date: string;
      note: string;
      createdAt: number;
    }[]
  >([]);
  const [sportsMatch, setSportsMatch] = useState("");
  const [sportsCompetition, setSportsCompetition] = useState("");
  const [sportsDate, setSportsDate] = useState("");
  const [sportsNote, setSportsNote] = useState("");
  const [loadingCountries, setLoadingCountries] = useState(true);
  const [loadingData, setLoadingData] = useState(false);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState("");

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(storageKey) || "{}");
      setFavorites(
        Array.isArray(saved.favorites)
          ? saved.favorites.filter((x: unknown) => typeof x === "string")
          : [],
      );
      setSportsEntries(Array.isArray(saved.sportsEntries) ? saved.sportsEntries : []);
    } catch {
      toast.error("Saved country list could not be loaded.");
    }
  }, [storageKey]);

  useEffect(() => {
    let active = true;
    fetch("https://api.worldbank.org/v2/country?format=json&per_page=400")
      .then((response) => {
        if (!response.ok) throw new Error("Country catalogue unavailable.");
        return response.json();
      })
      .then((data) => {
        if (!Array.isArray(data) || !Array.isArray(data[1]))
          throw new Error("Unexpected country catalogue response.");
        const list = (data[1] as WorldCountry[])
          .filter((item) => item.id && item.name && item.region?.value !== "Aggregates")
          .sort((a, b) => a.name.localeCompare(b.name));
        if (active) setCountries(list);
      })
      .catch((e) => {
        if (active) setError(e instanceof Error ? e.message : "Could not load country list.");
      })
      .finally(() => {
        if (active) setLoadingCountries(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoadingData(true);
      setError("");
      const fetchCountry = async (code: string) => {
        const entries = await Promise.all(
          worldIndicators.map(async (indicator) => {
            const url =
              "https://api.worldbank.org/v2/country/" +
              encodeURIComponent(code) +
              "/indicator/" +
              indicator.id +
              "?date=" +
              yearRange +
              "&format=json&per_page=100";
            const response = await fetch(url);
            if (!response.ok)
              throw new Error("The World Bank data service is temporarily unavailable.");
            const json = await response.json();
            const rows = Array.isArray(json) && Array.isArray(json[1]) ? json[1] : [];
            return [
              indicator.id,
              rows
                .map((row: { date: string; value: number | null }) => ({
                  date: row.date,
                  value: row.value,
                }))
                .filter((row: WorldIndicatorPoint) => row.value !== null)
                .sort(
                  (a: WorldIndicatorPoint, b: WorldIndicatorPoint) =>
                    Number(a.date) - Number(b.date),
                ),
            ] as const;
          }),
        );
        return Object.fromEntries(entries) as Record<string, WorldIndicatorPoint[]>;
      };
      try {
        const main = await fetchCountry(country);
        const comparison = compareCountry ? await fetchCountry(compareCountry) : {};
        if (active) {
          setPoints(main);
          setComparePoints(comparison);
          setUpdatedAt(new Date().toISOString());
        }
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : "Could not retrieve statistics.");
      } finally {
        if (active) setLoadingData(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [country, compareCountry, yearRange]);

  const filteredCountries = useMemo(
    () =>
      countries.filter(
        (item) =>
          item.name.toLowerCase().includes(search.toLowerCase()) ||
          item.id.toLowerCase() === search.toLowerCase(),
      ),
    [countries, search],
  );
  const selectedCountry = countries.find((item) => item.id === country);
  const selectedComparison = countries.find((item) => item.id === compareCountry);
  function toggleFavorite(code: string) {
    const next = favorites.includes(code)
      ? favorites.filter((x) => x !== code)
      : [...favorites, code];
    setFavorites(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify({ favorites: next, sportsEntries }));
    } catch {
      toast.error("Could not save your country favourites.");
    }
  }
  function saveSportsEntry() {
    if (!sportsMatch.trim() || !sportsCompetition.trim() || !sportsDate) {
      toast.error("Enter a match, competition and date.");
      return;
    }
    const next = [
      {
        id: crypto.randomUUID(),
        match: sportsMatch.trim(),
        competition: sportsCompetition.trim(),
        date: sportsDate,
        note: sportsNote.trim(),
        createdAt: Date.now(),
      },
      ...sportsEntries,
    ].slice(0, 100);
    setSportsEntries(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify({ favorites, sportsEntries: next }));
    } catch {
      toast.error("Could not save your sports tracker.");
      return;
    }
    setSportsMatch("");
    setSportsCompetition("");
    setSportsDate("");
    setSportsNote("");
    toast.success("Match added to your personal tracker.");
  }
  function removeSportsEntry(id: string) {
    const next = sportsEntries.filter((entry) => entry.id !== id);
    setSportsEntries(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify({ favorites, sportsEntries: next }));
    } catch {
      toast.error("Could not update your saved tracker.");
    }
  }
  function exportCsv() {
    const rows = [["Country", "Indicator", "Year", "Value", "Unit", "Source"]];
    for (const indicator of worldIndicators)
      for (const point of points[indicator.id] || [])
        rows.push([
          selectedCountry?.name || country,
          indicator.label,
          point.date,
          String(point.value),
          indicator.unit,
          "World Bank",
        ]);
    const csv = rows
      .map((row) => row.map((cell) => '"' + cell.replace(/"/g, '""') + '"').join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "atfun-world-data-" + country.toLowerCase() + ".csv";
    anchor.click();
    URL.revokeObjectURL(url);
    toast.success("World data CSV exported.");
  }

  return (
    <section className="mx-auto w-full max-w-4xl space-y-4 p-4">
      <div className="rounded-2xl bg-gradient-to-br from-green-950 via-green-800 to-lime-600 p-4 text-white shadow-lg">
        <div className="flex items-center gap-3">
          <Link
            to="/feed"
            aria-label="Back to ATFUN"
            className="rounded-full border border-white/40 px-3 py-2"
          >
            ←
          </Link>
          <span className="text-2xl">📊</span>
          <h1 className="text-xl font-black">WORLD DATA & STATISTICS</h1>
        </div>
        <p className="mt-2 text-sm text-green-100">
          Explore countries, compare economic and demographic indicators, and download source data.
        </p>
        <p className="mt-3 rounded-xl border border-white/20 bg-white/10 p-3 text-xs leading-5">
          Statistics are retrieved from the World Bank Open Data API. Each indicator may have a
          different latest reporting year. Figures are estimates or official national submissions as
          defined by the source.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-bold">
          Select country
          <select
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            disabled={loadingCountries}
            className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-3 font-normal"
          >
            {countries.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-bold">
          Compare with (optional)
          <select
            value={compareCountry}
            onChange={(e) => setCompareCountry(e.target.value)}
            className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-3 font-normal"
          >
            <option value="">No comparison</option>
            {countries
              .filter((item) => item.id !== country)
              .map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
          </select>
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => toggleFavorite(country)}
          className="rounded-full border border-border px-3 py-2 text-sm font-bold"
        >
          {favorites.includes(country) ? "★ Saved country" : "☆ Save country"}
        </button>
        <button
          type="button"
          onClick={exportCsv}
          disabled={!Object.values(points).some((values) => values.length)}
          className="rounded-full border border-border px-3 py-2 text-sm font-bold disabled:opacity-40"
        >
          ↓ Export CSV
        </button>
        <label className="ml-auto text-xs font-semibold text-muted-foreground">
          History
          <select
            value={yearRange}
            onChange={(e) => setYearRange(e.target.value)}
            className="ml-2 rounded-lg border border-border bg-background px-2 py-2 text-xs"
          >
            <option value="2015:2024">2015–2024</option>
            <option value="2010:2024">2010–2024</option>
            <option value="2000:2024">2000–2024</option>
          </select>
        </label>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {(
          [
            ["overview", "Overview"],
            ["trends", "Trends"],
            ["population", "Population"],
            ["sports", "Sports"],
            ["saved", "Saved"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            aria-pressed={tab === id}
            className={
              "min-h-10 rounded-xl border px-2 py-2 text-sm font-extrabold " +
              (tab === id ? "border-green-800 bg-green-800 text-white" : "border-border bg-card")
            }
          >
            {label}
          </button>
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:bg-red-950/30 dark:text-red-200"
        >
          {error}{" "}
          <button
            type="button"
            onClick={() => setYearRange((v) => (v === "2015:2024" ? "2010:2024" : "2015:2024"))}
            className="font-bold underline"
          >
            Retry
          </button>
        </div>
      )}
      {loadingData && (
        <p className="py-5 text-center text-sm text-muted-foreground">
          Loading official country indicators…
        </p>
      )}

      {tab === "overview" && !loadingData && (
        <div className="space-y-3">
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-green-700">
                  Country profile
                </p>
                <h2 className="text-xl font-black">{selectedCountry?.name || country}</h2>
                <p className="text-xs text-muted-foreground">
                  {selectedCountry?.region?.value || "Region not available"} ·{" "}
                  {selectedCountry?.incomeLevel?.value || "Income group not available"}
                </p>
              </div>
              <span className="text-3xl">🌍</span>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {worldIndicators.map((indicator) => {
              const values = points[indicator.id] || [];
              const latest = values[values.length - 1];
              const compareValues = comparePoints[indicator.id] || [];
              const compareLatest = compareValues[compareValues.length - 1];
              return (
                <article key={indicator.id} className="rounded-xl border border-border bg-card p-4">
                  <p className="text-xs font-bold text-muted-foreground">{indicator.label}</p>
                  <p className="mt-1 text-2xl font-black">
                    {worldNumber(latest?.value, indicator.format)}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {latest ? "Year: " + latest.date : "No value reported for selected period"} ·{" "}
                    {indicator.unit}
                  </p>
                  {compareCountry && (
                    <p className="mt-2 border-t border-border pt-2 text-xs">
                      {" "}
                      {selectedComparison?.name || compareCountry}:{" "}
                      <b>{worldNumber(compareLatest?.value, indicator.format)}</b>
                      {compareLatest ? " (" + compareLatest.date + ")" : ""}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {tab === "trends" && (
        <div className="space-y-4">
          {worldIndicators.map((indicator) => {
            const values = points[indicator.id] || [];
            const max = Math.max(...values.map((point) => point.value || 0), 1);
            return (
              <article key={indicator.id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-extrabold">{indicator.label}</h3>
                    <p className="text-xs text-muted-foreground">{indicator.description}</p>
                  </div>
                  <span className="text-xs text-muted-foreground">{indicator.unit}</span>
                </div>
                <div className="mt-3 flex h-36 items-end gap-1 border-b border-border pb-1">
                  {values.map((point) => (
                    <div
                      key={point.date}
                      className="group relative flex h-full min-w-0 flex-1 items-end justify-center"
                      title={point.date + ": " + point.value}
                    >
                      <div
                        className="w-full max-w-8 rounded-t bg-green-600/80"
                        style={{ height: Math.max(3, ((point.value || 0) / max) * 100) + "%" }}
                      />
                      <span className="absolute -bottom-5 text-[9px] text-muted-foreground">
                        {point.date.slice(2)}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="mt-6 text-xs text-muted-foreground">
                  {values.length} annual observations
                </p>
              </article>
            );
          })}
        </div>
      )}

      {tab === "population" && (
        <div className="space-y-3">
          <div className="rounded-xl border border-border bg-card p-4">
            <h2 className="text-lg font-black">👥 Population Growth & Demographics</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Explore population change, urbanisation and fertility using World Bank indicators.
              These are historical reported observations, not real-time population counts.
            </p>
          </div>
          {(
            [
              "SP.POP.TOTL",
              "SP.POP.GROW",
              "SP.URB.TOTL.IN.ZS",
              "SP.DYN.TFRT.IN",
              "SP.DYN.LE00.IN",
            ] as const
          ).map((id) => {
            const indicator = worldIndicators.find((item) => item.id === id)!;
            const values = points[id] || [];
            const latest = values[values.length - 1];
            const comparison = comparePoints[id] || [];
            const other = comparison[comparison.length - 1];
            return (
              <article key={id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-extrabold">{indicator.label}</h3>
                    <p className="text-xs text-muted-foreground">{indicator.description}</p>
                  </div>
                  <span className="text-right text-[10px] text-muted-foreground">
                    {indicator.unit}
                  </span>
                </div>
                <p className="mt-2 text-2xl font-black">
                  {worldNumber(latest?.value, indicator.format)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {latest
                    ? "Latest available year: " + latest.date
                    : "No reported value in this period"}
                </p>
                {compareCountry && (
                  <p className="mt-2 border-t border-border pt-2 text-xs">
                    {selectedComparison?.name}: <b>{worldNumber(other?.value, indicator.format)}</b>
                    {other ? " (" + other.date + ")" : ""}
                  </p>
                )}
                <div className="mt-3 flex h-20 items-end gap-1">
                  {values.map((point) => {
                    const max = Math.max(...values.map((x) => x.value || 0), 1);
                    return (
                      <div
                        key={point.date}
                        title={point.date + ": " + point.value}
                        className="min-w-0 flex-1 rounded-t bg-green-600/75"
                        style={{ height: Math.max(3, ((point.value || 0) / max) * 100) + "%" }}
                      />
                    );
                  })}
                </div>
              </article>
            );
          })}
          <p className="text-xs text-muted-foreground">
            Population definitions, census schedules and estimates differ by country. Check the
            source metadata before comparing figures.
          </p>
        </div>
      )}

      {tab === "sports" && (
        <div className="space-y-3">
          <div className="rounded-xl border border-border bg-card p-4">
            <h2 className="text-lg font-black">🏆 World Sports Updates</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Keep a personal fixture and result notebook. No live score feed or licensed
              sports-data connection is currently enabled, so entries you add are clearly personal
              notes—not verified live scores.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <a
                href="https://www.fifa.com/"
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-border px-3 py-2 text-xs font-bold underline"
              >
                FIFA
              </a>
              <a
                href="https://www.espn.com/"
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-border px-3 py-2 text-xs font-bold underline"
              >
                ESPN
              </a>
              <a
                href="https://www.cafonline.com/"
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-border px-3 py-2 text-xs font-bold underline"
              >
                CAF
              </a>
              <a
                href="https://www.premierleague.com/"
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-border px-3 py-2 text-xs font-bold underline"
              >
                Premier League
              </a>
            </div>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <h3 className="font-extrabold">Add a fixture or result note</h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-semibold">
                Match / teams
                <input
                  value={sportsMatch}
                  onChange={(e) => setSportsMatch(e.target.value)}
                  maxLength={100}
                  placeholder="e.g. Kenya vs Uganda"
                  className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-3 font-normal"
                />
              </label>
              <label className="text-sm font-semibold">
                Competition
                <input
                  value={sportsCompetition}
                  onChange={(e) => setSportsCompetition(e.target.value)}
                  maxLength={80}
                  placeholder="e.g. AFCON qualifiers"
                  className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-3 font-normal"
                />
              </label>
              <label className="text-sm font-semibold">
                Fixture / result date
                <input
                  type="date"
                  value={sportsDate}
                  onChange={(e) => setSportsDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-3 font-normal"
                />
              </label>
              <label className="text-sm font-semibold">
                Score or personal note
                <input
                  value={sportsNote}
                  onChange={(e) => setSportsNote(e.target.value)}
                  maxLength={180}
                  placeholder="Optional note; verify scores with source"
                  className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-3 font-normal"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={saveSportsEntry}
              className="mt-3 rounded-xl bg-green-800 px-4 py-3 font-bold text-white"
            >
              Save match note
            </button>
          </div>
          <div className="space-y-2">
            <h3 className="font-extrabold">Your saved matches ({sportsEntries.length})</h3>
            {sportsEntries.length ? (
              sportsEntries.map((entry) => (
                <article key={entry.id} className="rounded-xl border border-border bg-card p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold">{entry.match}</p>
                      <p className="text-xs text-muted-foreground">
                        {entry.competition} · {entry.date}
                      </p>
                      {entry.note && <p className="mt-2 text-sm">{entry.note}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeSportsEntry(entry.id)}
                      className="text-xs font-bold text-destructive underline"
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">No saved match notes yet.</p>
            )}
          </div>
        </div>
      )}

      {tab === "saved" && (
        <div className="space-y-2">
          <h2 className="font-extrabold">Saved countries</h2>
          {favorites.length ? (
            favorites.map((code) => {
              const item = countries.find((x) => x.id === code);
              return (
                <div
                  key={code}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card p-3"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setCountry(code);
                      setTab("overview");
                    }}
                    className="text-left font-bold"
                  >
                    {item?.name || code}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFavorite(code)}
                    className="text-sm text-destructive underline"
                  >
                    Remove
                  </button>
                </div>
              );
            })
          ) : (
            <p className="text-sm text-muted-foreground">
              No saved countries yet. Save a country from its profile.
            </p>
          )}
        </div>
      )}

      {updatedAt && (
        <p className="text-right text-[11px] text-muted-foreground">
          Retrieved {new Date(updatedAt).toLocaleString()}
        </p>
      )}
      <div className="rounded-xl border border-border bg-muted/40 p-3 text-xs leading-5 text-muted-foreground">
        Source: World Bank Open Data API ·{" "}
        <a
          href="https://data.worldbank.org/"
          target="_blank"
          rel="noreferrer"
          className="font-bold underline"
        >
          data.worldbank.org
        </a>{" "}
        ·{" "}
        <a
          href="https://datahelpdesk.worldbank.org/knowledgebase/articles/889392-about-the-indicators-api-documentation"
          target="_blank"
          rel="noreferrer"
          className="font-bold underline"
        >
          API documentation
        </a>
        . Some indicators are delayed, revised or unavailable for certain countries and years. This
        is a statistics explorer, not financial or policy advice.
      </div>
    </section>
  );
}

type WeatherPlace = {
  id: number;
  name: string;
  country?: string;
  admin1?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
};
type WeatherSnapshot = {
  current?: {
    time: string;
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    is_day: number;
    precipitation: number;
    wind_speed_10m: number;
    weather_code: number;
  };
  hourly?: {
    time: string[];
    temperature_2m: number[];
    precipitation_probability: number[];
    weather_code: number[];
  };
  daily?: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_probability_max: number[];
    sunrise: string[];
    sunset: string[];
  };
};
const weatherDescription = (code: number) =>
  code === 0
    ? "Clear sky"
    : code <= 3
      ? "Partly cloudy"
      : code === 45 || code === 48
        ? "Fog"
        : code <= 57
          ? "Drizzle"
          : code <= 67
            ? "Rain"
            : code <= 77
              ? "Snow"
              : code <= 82
                ? "Rain showers"
                : code <= 86
                  ? "Snow showers"
                  : code <= 99
                    ? "Thunderstorm"
                    : "Conditions unavailable";
const weatherIcon = (code: number, day = true) =>
  code === 0
    ? day
      ? "☀️"
      : "🌙"
    : code <= 3
      ? "⛅"
      : code <= 48
        ? "🌫️"
        : code <= 67 || (code >= 80 && code <= 82)
          ? "🌧️"
          : code <= 77 || code <= 86
            ? "🌨️"
            : "⛈️";
const weatherTemp = (n: number | undefined) =>
  Number.isFinite(n) ? Math.round(n as number) + "°" : "—";

function WeatherForecastCenter() {
  const { userId } = Route.useRouteContext();
  const storageKey = "atfun_weather_v1_" + userId;
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState<WeatherPlace[]>([]);
  const [place, setPlace] = useState<WeatherPlace | null>(null);
  const [weather, setWeather] = useState<WeatherSnapshot | null>(null);
  const [saved, setSaved] = useState<WeatherPlace[]>([]);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [loadingWeather, setLoadingWeather] = useState(false);
  const [error, setError] = useState("");
  const [unit, setUnit] = useState<"celsius" | "fahrenheit">("celsius");
  const [tab, setTab] = useState<"today" | "week" | "saved">("today");

  useEffect(() => {
    try {
      const data = JSON.parse(window.localStorage.getItem(storageKey) || "{}");
      if (Array.isArray(data.saved)) setSaved(data.saved);
      if (data.place && typeof data.place.latitude === "number") setPlace(data.place);
    } catch {
      toast.error("Saved weather locations could not be loaded.");
    }
  }, [storageKey]);

  useEffect(() => {
    if (!place) return;
    let active = true;
    setLoadingWeather(true);
    setError("");
    const params = new URLSearchParams({
      latitude: String(place.latitude),
      longitude: String(place.longitude),
      current:
        "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m",
      hourly: "temperature_2m,precipitation_probability,weather_code",
      daily:
        "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset",
      forecast_days: "7",
      timezone: "auto",
      temperature_unit: unit,
    });
    fetch("https://api.open-meteo.com/v1/forecast?" + params.toString())
      .then((response) => {
        if (!response.ok) throw new Error("Weather service is unavailable. Please try again.");
        return response.json();
      })
      .then((data: WeatherSnapshot) => {
        if (active) setWeather(data);
      })
      .catch((e) => {
        if (active) setError(e instanceof Error ? e.message : "Could not retrieve forecast.");
      })
      .finally(() => {
        if (active) setLoadingWeather(false);
      });
    return () => {
      active = false;
    };
  }, [place, unit]);

  async function searchPlaces(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (query.trim().length < 2) {
      setError("Enter at least two characters for a location.");
      return;
    }
    setLoadingSearch(true);
    setError("");
    setPlaces([]);
    try {
      const params = new URLSearchParams({
        name: query.trim(),
        count: "8",
        language: "en",
        format: "json",
      });
      const response = await fetch(
        "https://geocoding-api.open-meteo.com/v1/search?" + params.toString(),
      );
      if (!response.ok) throw new Error("Location search is unavailable.");
      const data = await response.json();
      setPlaces(Array.isArray(data.results) ? data.results : []);
      if (!data.results?.length) setError("No matching places found. Try a nearby town or city.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not search for this place.");
    } finally {
      setLoadingSearch(false);
    }
  }
  function choosePlace(next: WeatherPlace) {
    setPlace(next);
    setWeather(null);
    setPlaces([]);
    setTab("today");
    try {
      window.localStorage.setItem(storageKey, JSON.stringify({ place: next, saved }));
    } catch {
      toast.error("Could not remember the selected location.");
    }
  }
  function toggleSaved(next: WeatherPlace) {
    const exists = saved.some((item) => item.id === next.id);
    const updated = exists
      ? saved.filter((item) => item.id !== next.id)
      : [...saved, next].slice(0, 20);
    setSaved(updated);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify({ place, saved: updated }));
    } catch {
      toast.error("Could not save this location.");
    }
  }
  const current = weather?.current;
  const hourly = weather?.hourly;
  const daily = weather?.daily;
  const locationLabel = place
    ? [place.name, place.admin1, place.country].filter(Boolean).join(", ")
    : "Choose a location";

  return (
    <section className="mx-auto w-full max-w-4xl space-y-4 p-4">
      <div className="rounded-2xl bg-gradient-to-br from-sky-950 via-blue-800 to-cyan-500 p-4 text-white shadow-lg">
        <div className="flex items-center gap-3">
          <Link
            to="/feed"
            aria-label="Back to ATFUN"
            className="rounded-full border border-white/40 px-3 py-2"
          >
            ←
          </Link>
          <span className="text-2xl">🌦️</span>
          <h1 className="text-xl font-black">WEATHER FORECAST</h1>
        </div>
        <p className="mt-2 text-sm text-sky-100">
          Current conditions, hourly outlook and seven-day forecasts for locations worldwide.
        </p>
        <form onSubmit={searchPlaces} className="mt-4 flex gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            maxLength={90}
            placeholder="Search town, city or country…"
            className="min-w-0 flex-1 rounded-xl bg-white px-3 py-3 text-sm font-semibold text-slate-900 placeholder:text-slate-500"
          />
          <button
            disabled={loadingSearch}
            className="rounded-xl bg-slate-950 px-4 py-3 text-sm font-bold text-white disabled:opacity-50"
          >
            {loadingSearch ? "…" : "Search"}
          </button>
        </form>
        {places.length > 0 && (
          <div className="mt-2 max-h-56 space-y-1 overflow-y-auto rounded-xl bg-white p-2 text-slate-900">
            {places.map((item) => (
              <button
                type="button"
                key={item.id}
                onClick={() => choosePlace(item)}
                className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-sky-50"
              >
                <b>{item.name}</b>
                <span className="block text-xs text-slate-500">
                  {[item.admin1, item.country].filter(Boolean).join(", ")}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-800 dark:bg-red-950/30 dark:text-red-200"
        >
          {error}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
            Selected location
          </p>
          <h2 className="text-lg font-black">{locationLabel}</h2>
        </div>
        <div className="flex gap-1 rounded-full border border-border p-1">
          <button
            type="button"
            onClick={() => setUnit("celsius")}
            className={
              "rounded-full px-3 py-1 text-sm font-bold " +
              (unit === "celsius" ? "bg-primary text-primary-foreground" : "")
            }
          >
            °C
          </button>
          <button
            type="button"
            onClick={() => setUnit("fahrenheit")}
            className={
              "rounded-full px-3 py-1 text-sm font-bold " +
              (unit === "fahrenheit" ? "bg-primary text-primary-foreground" : "")
            }
          >
            °F
          </button>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setTab("today")}
          className={
            "rounded-xl border p-2 text-sm font-bold " +
            (tab === "today" ? "border-blue-800 bg-blue-800 text-white" : "border-border bg-card")
          }
        >
          Today
        </button>
        <button
          type="button"
          onClick={() => setTab("week")}
          className={
            "rounded-xl border p-2 text-sm font-bold " +
            (tab === "week" ? "border-blue-800 bg-blue-800 text-white" : "border-border bg-card")
          }
        >
          7 days
        </button>
        <button
          type="button"
          onClick={() => setTab("saved")}
          className={
            "rounded-xl border p-2 text-sm font-bold " +
            (tab === "saved" ? "border-blue-800 bg-blue-800 text-white" : "border-border bg-card")
          }
        >
          Saved
        </button>
      </div>
      {!place && tab !== "saved" && (
        <div className="rounded-xl border border-dashed border-border p-6 text-center">
          <span className="text-4xl">🌍</span>
          <p className="mt-2 font-bold">Search for a place to see its forecast</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try Nairobi, Kisumu, Mombasa or any city worldwide.
          </p>
        </div>
      )}
      {loadingWeather && (
        <p className="py-5 text-center text-sm text-muted-foreground">Loading forecast…</p>
      )}
      {tab === "today" && current && !loadingWeather && (
        <div className="space-y-3">
          <div className="rounded-2xl border border-border bg-card p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm text-muted-foreground">Current conditions</p>
                <p className="text-5xl font-black">{weatherTemp(current.temperature_2m)}</p>
                <p className="font-bold">{weatherDescription(current.weather_code)}</p>
                <p className="text-xs text-muted-foreground">
                  Feels like {weatherTemp(current.apparent_temperature)}
                </p>
              </div>
              <span className="text-6xl">
                {weatherIcon(current.weather_code, current.is_day === 1)}
              </span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-3 text-sm">
              <p>
                💧 Humidity <b>{current.relative_humidity_2m}%</b>
              </p>
              <p>
                💨 Wind <b>{Math.round(current.wind_speed_10m)} km/h</b>
              </p>
              <p>
                🌧️ Precipitation <b>{current.precipitation} mm</b>
              </p>
              <p>
                🕒 Local time{" "}
                <b>
                  {weather?.current
                    ? new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                    : "—"}
                </b>
              </p>
            </div>
            <button
              type="button"
              onClick={() => place && toggleSaved(place)}
              className="mt-4 rounded-full border border-border px-3 py-2 text-sm font-bold"
            >
              {saved.some((item) => item.id === place?.id) ? "★ Saved location" : "☆ Save location"}
            </button>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <h3 className="font-extrabold">Next 24 hours</h3>
            <div className="mt-3 flex gap-3 overflow-x-auto pb-2">
              {(hourly?.time || [])
                .slice(
                  Math.max(
                    0,
                    (hourly?.time || []).findIndex(
                      (time) => time >= (current?.time || new Date().toISOString().slice(0, 13)),
                    ),
                    0,
                  ),
                  Math.max(
                    0,
                    (hourly?.time || []).findIndex(
                      (time) => time >= (current?.time || new Date().toISOString().slice(0, 13)),
                    ),
                    0,
                  ) + 24,
                )
                .map((time, index) => (
                  <div key={time} className="min-w-16 text-center">
                    <p className="text-xs text-muted-foreground">
                      {new Date(time).toLocaleTimeString([], { hour: "2-digit" })}
                    </p>
                    <p className="my-2 text-xl">{weatherIcon(hourly?.weather_code[index] ?? 0)}</p>
                    <p className="text-sm font-black">
                      {weatherTemp(hourly?.temperature_2m[index])}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      💧 {hourly?.precipitation_probability[index] ?? 0}%
                    </p>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
      {tab === "week" && daily && (
        <div className="space-y-2">
          {daily.time.map((date, index) => (
            <article
              key={date}
              className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3"
            >
              <div className="min-w-0">
                <p className="font-bold">
                  {new Date(date + "T12:00:00").toLocaleDateString([], {
                    weekday: "long",
                    month: "short",
                    day: "numeric",
                  })}
                </p>
                <p className="text-xs text-muted-foreground">
                  {weatherDescription(daily.weather_code[index] ?? 0)} · Rain chance{" "}
                  {daily.precipitation_probability_max[index] ?? 0}%
                </p>
              </div>
              <span className="text-2xl">{weatherIcon(daily.weather_code[index] ?? 0)}</span>
              <div className="text-right text-sm font-black">
                {weatherTemp(daily.temperature_2m_max[index] ?? 0)}{" "}
                <span className="text-muted-foreground">
                  {weatherTemp(daily.temperature_2m_min[index] ?? 0)}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
      {tab === "saved" && (
        <div className="space-y-2">
          <h3 className="font-extrabold">Saved locations</h3>
          {saved.length ? (
            saved.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card p-3"
              >
                <button
                  type="button"
                  onClick={() => choosePlace(item)}
                  className="min-w-0 text-left font-bold"
                >
                  {[item.name, item.admin1, item.country].filter(Boolean).join(", ")}
                </button>
                <button
                  type="button"
                  onClick={() => toggleSaved(item)}
                  className="text-sm font-bold text-destructive underline"
                >
                  Remove
                </button>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">No saved locations yet.</p>
          )}
        </div>
      )}
      <div className="rounded-xl border border-border bg-muted/40 p-3 text-xs leading-5 text-muted-foreground">
        Weather data provided by{" "}
        <a
          href="https://open-meteo.com/"
          target="_blank"
          rel="noreferrer"
          className="font-bold underline"
        >
          Open-Meteo
        </a>
        . Forecasts are model-based estimates, can change, and should not replace official
        severe-weather alerts. Internet access is required. Location searches use Open-Meteo
        Geocoding.
      </div>
    </section>
  );
}

type ServiceEntry = {
  id: string;
  name: string;
  category: string;
  area: string;
  phone: string;
  website: string;
  details: string;
  saved: boolean;
  createdAt: number;
};
const serviceCategories = [
  "All services",
  "Repairs & maintenance",
  "Health & wellness",
  "Transport",
  "Education & training",
  "Home & cleaning",
  "Professional services",
  "Technology",
  "Other",
];
function ServiceCenter() {
  const { userId } = Route.useRouteContext();
  const storageKey = "atfun_service_center_v1_" + userId;
  const [entries, setEntries] = useState<ServiceEntry[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All services");
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [entryCategory, setEntryCategory] = useState("Repairs & maintenance");
  const [area, setArea] = useState("");
  const [phone, setPhone] = useState("");
  const [website, setWebsite] = useState("");
  const [details, setDetails] = useState("");
  const [savedOnly, setSavedOnly] = useState(false);
  useEffect(() => {
    try {
      const raw = JSON.parse(window.localStorage.getItem(storageKey) || "[]");
      if (Array.isArray(raw))
        setEntries(
          raw.filter(
            (x): x is ServiceEntry => x && typeof x.id === "string" && typeof x.name === "string",
          ),
        );
    } catch {
      toast.error("Your saved service contacts could not be loaded.");
    }
  }, [storageKey]);
  const persist = (next: ServiceEntry[]) => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
      setEntries(next);
      return true;
    } catch {
      toast.error("Device storage is full. Remove old contacts and try again.");
      return false;
    }
  };
  const visible = entries
    .filter((item) => {
      const haystack = [item.name, item.category, item.area, item.details].join(" ").toLowerCase();
      return (
        (category === "All services" || item.category === category) &&
        (!savedOnly || item.saved) &&
        haystack.includes(query.trim().toLowerCase())
      );
    })
    .sort((a, b) => Number(b.saved) - Number(a.saved) || b.createdAt - a.createdAt);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanName = name.trim(),
      cleanArea = area.trim(),
      cleanPhone = phone.trim(),
      cleanWebsite = website.trim(),
      cleanDetails = details.trim();
    if (cleanName.length < 2 || cleanArea.length < 2) {
      toast.error("Enter a provider name and location.");
      return;
    }
    if (cleanPhone.length > 40 || cleanWebsite.length > 240 || cleanDetails.length > 1000) {
      toast.error("One of the fields is too long.");
      return;
    }
    let safeWebsite = "";
    if (cleanWebsite) {
      try {
        const u = new URL(cleanWebsite);
        if (!["https:", "http:"].includes(u.protocol)) throw new Error();
        safeWebsite = u.href;
      } catch {
        toast.error("Enter a valid http or https website link.");
        return;
      }
    }
    const next = [
      {
        id: crypto.randomUUID(),
        name: cleanName,
        category: entryCategory,
        area: cleanArea,
        phone: cleanPhone,
        website: safeWebsite,
        details: cleanDetails,
        saved: false,
        createdAt: Date.now(),
      },
      ...entries,
    ].slice(0, 150);
    if (persist(next)) {
      setName("");
      setArea("");
      setPhone("");
      setWebsite("");
      setDetails("");
      setShowForm(false);
      toast.success("Service contact saved on this device.");
    }
  };
  const toggleSaved = (id: string) =>
    persist(entries.map((x) => (x.id === id ? { ...x, saved: !x.saved } : x)));
  const remove = (id: string) => {
    if (window.confirm("Delete this saved service contact?"))
      persist(entries.filter((x) => x.id !== id));
  };
  const exportList = () => {
    const rows = [
      ["Provider", "Category", "Area", "Phone", "Website", "Details"],
      ...entries.map((x) => [x.name, x.category, x.area, x.phone, x.website, x.details]),
    ];
    const csv = rows
      .map((row) => row.map((v) => '"' + String(v ?? "").replace(/"/g, '""') + '"').join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "atfun-service-contacts.csv";
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <section className="mx-auto w-full max-w-3xl space-y-4 p-4">
      <div className="rounded-2xl bg-gradient-to-br from-indigo-950 via-indigo-800 to-violet-600 p-5 text-white shadow-lg">
        <div className="flex items-center gap-3">
          <Link
            to="/feed"
            className="rounded-full border border-white/40 px-3 py-2"
            aria-label="Back to ATFUN"
          >
            ←
          </Link>
          <span className="text-3xl">🧰</span>
          <h1 className="text-xl font-black">ATFUN SERVICE CENTER</h1>
        </div>
        <p className="mt-2 text-sm text-indigo-100">
          Keep useful service-provider contacts, organise them by category and find them quickly.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="rounded-full bg-white px-4 py-2 text-sm font-extrabold text-indigo-950"
          >
            {showForm ? "Close form" : "+ Add service contact"}
          </button>
          <button
            type="button"
            onClick={() => setSavedOnly((v) => !v)}
            className="rounded-full border border-white/60 px-4 py-2 text-sm font-bold"
          >
            {savedOnly ? "Show all contacts" : "★ Saved contacts"}
          </button>
          <button
            type="button"
            onClick={exportList}
            disabled={!entries.length}
            className="rounded-full border border-white/60 px-4 py-2 text-sm font-bold disabled:opacity-40"
          >
            Export CSV
          </button>
        </div>
      </div>
      {showForm && (
        <form onSubmit={submit} className="space-y-3 rounded-2xl border border-border bg-card p-4">
          <h2 className="font-extrabold">Save a service provider</h2>
          <p className="text-xs text-muted-foreground">
            These details are private to your account on this device. Saving a provider does not
            verify or publish them.
          </p>
          <label className="block text-sm font-semibold">
            Provider or company name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
              required
              className="mt-1 w-full rounded-xl border border-border bg-background p-3"
              placeholder="Name of provider"
            />
          </label>
          <label className="block text-sm font-semibold">
            Service category
            <select
              value={entryCategory}
              onChange={(e) => setEntryCategory(e.target.value)}
              className="mt-1 w-full rounded-xl border border-border bg-background p-3"
            >
              {serviceCategories.slice(1).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-semibold">
            Town / area
            <input
              value={area}
              onChange={(e) => setArea(e.target.value)}
              maxLength={100}
              required
              className="mt-1 w-full rounded-xl border border-border bg-background p-3"
              placeholder="e.g. Kisumu, Kenya"
            />
          </label>
          <label className="block text-sm font-semibold">
            Phone or contact (optional)
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              maxLength={40}
              className="mt-1 w-full rounded-xl border border-border bg-background p-3"
              placeholder="Phone number or public contact"
            />
          </label>
          <label className="block text-sm font-semibold">
            Website (optional)
            <input
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              maxLength={240}
              className="mt-1 w-full rounded-xl border border-border bg-background p-3"
              placeholder="https://…"
            />
          </label>
          <label className="block text-sm font-semibold">
            Notes (optional)
            <textarea
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              maxLength={1000}
              rows={3}
              className="mt-1 w-full rounded-xl border border-border bg-background p-3"
              placeholder="Services offered, opening times, your experience…"
            />
          </label>
          <button className="w-full rounded-xl bg-primary p-3 font-bold text-primary-foreground">
            Save contact
          </button>
        </form>
      )}
      <div className="flex flex-wrap gap-2">
        <input
          aria-label="Search service contacts"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search provider, service or area…"
          className="min-w-0 flex-1 rounded-xl border border-border bg-background p-3 text-sm"
        />
        <select
          aria-label="Filter by category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="max-w-full rounded-xl border border-border bg-background p-3 text-sm"
        >
          {serviceCategories.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      <div className="flex items-center justify-between">
        <h2 className="font-extrabold">{savedOnly ? "Saved contacts" : "Your service contacts"}</h2>
        <span className="text-xs text-muted-foreground">
          {visible.length} shown · {entries.length} total
        </span>
      </div>
      {visible.length ? (
        visible.map((item) => (
          <article key={item.id} className="space-y-2 rounded-2xl border border-border bg-card p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="break-words font-extrabold">{item.name}</h3>
                <p className="text-xs text-muted-foreground">
                  {item.category} · {item.area}
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleSaved(item.id)}
                aria-label={item.saved ? "Remove from saved" : "Save contact"}
                className="shrink-0 rounded-full border border-border px-3 py-1 font-bold"
              >
                {item.saved ? "★" : "☆"}
              </button>
            </div>
            {item.details && <p className="whitespace-pre-wrap text-sm">{item.details}</p>}
            <div className="flex flex-wrap gap-2 text-sm">
              {item.phone && (
                <a
                  className="rounded-full border border-border px-3 py-2 font-semibold"
                  href={"tel:" + item.phone}
                >
                  Call: {item.phone}
                </a>
              )}
              {item.website && (
                <a
                  className="rounded-full border border-border px-3 py-2 font-semibold underline"
                  href={item.website}
                  target="_blank"
                  rel="noreferrer"
                >
                  Website ↗
                </a>
              )}
              <button
                type="button"
                onClick={() => remove(item.id)}
                className="rounded-full border border-destructive/40 px-3 py-2 font-semibold text-destructive"
              >
                Delete
              </button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Personal contact · not verified by ATFUN
            </p>
          </article>
        ))
      ) : (
        <div className="rounded-2xl border border-dashed border-border p-7 text-center">
          <span className="text-4xl">📍</span>
          <p className="mt-2 font-bold">No matching service contacts</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Add a provider you trust, then use search and categories to organise your list.
          </p>
        </div>
      )}
      <div className="rounded-xl border border-border bg-muted/40 p-4 text-xs leading-5 text-muted-foreground">
        <b className="text-foreground">Provider verification and free-data partnerships</b>
        <p className="mt-1">
          ATFUN does not currently verify providers, operate a public service directory, publish
          service announcements, or provide sponsored/free data. Check business identity, prices and
          service terms independently before paying or sharing personal information.
          Operator-sponsored data requires formal telecom agreements.
        </p>
      </div>
    </section>
  );
}

type LiveSessionRecord = {
  id: string;
  title: string;
  description: string;
  createdAt: number;
  duration: number;
  size: number;
};
function ATFUNLiveCenter() {
  const { userId } = Route.useRouteContext();
  const storageKey = "atfun_live_studio_v1_" + userId;
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef(0);
  const recordingUrlRef = useRef("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [microphoneEnabled, setMicrophoneEnabled] = useState(true);
  const [streamReady, setStreamReady] = useState(false);
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [recordingUrl, setRecordingUrl] = useState("");
  const [recordingName, setRecordingName] = useState("");
  const [sessions, setSessions] = useState<LiveSessionRecord[]>([]);
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    try {
      const parsed = JSON.parse(window.localStorage.getItem(storageKey) || "[]");
      if (Array.isArray(parsed))
        setSessions(
          parsed
            .filter((x) => x && typeof x.id === "string" && typeof x.title === "string")
            .slice(0, 30),
        );
    } catch {
      toast.error("Saved live-session history could not be loaded.");
    }
  }, [storageKey]);
  useEffect(() => {
    if (!recording) return;
    const timer = window.setInterval(
      () => setElapsed(Math.floor((Date.now() - startedAtRef.current) / 1000)),
      1000,
    );
    return () => window.clearInterval(timer);
  }, [recording]);
  useEffect(
    () => () => {
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== "inactive") recorder.stop();
      streamRef.current?.getTracks().forEach((track) => track.stop());
      if (recordingUrlRef.current) URL.revokeObjectURL(recordingUrlRef.current);
    },
    [],
  );
  const formatDuration = (seconds: number) =>
    Math.floor(seconds / 60)
      .toString()
      .padStart(2, "0") +
    ":" +
    (seconds % 60).toString().padStart(2, "0");
  const openStudio = async () => {
    if (!cameraEnabled && !microphoneEnabled) {
      setError("Enable at least the camera or microphone.");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(
        "Camera and microphone access is unavailable in this browser or connection. Use a secure HTTPS page on a supported device.",
      );
      return;
    }
    setBusy(true);
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: cameraEnabled ? { facingMode: "user" } : false,
        audio: microphoneEnabled,
      });
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      setStreamReady(true);
      toast.success("Studio preview is ready.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Camera or microphone permission was denied.");
    } finally {
      setBusy(false);
    }
  };
  const closeStudio = () => {
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setStreamReady(false);
  };
  const startRecording = () => {
    const stream = streamRef.current;
    if (!stream) {
      setError("Open the studio preview before recording.");
      return;
    }
    if (typeof MediaRecorder === "undefined") {
      setError("This browser does not support local recording.");
      return;
    }
    try {
      const mimeType = [
        "video/webm;codecs=vp9,opus",
        "video/webm;codecs=vp8,opus",
        "video/webm",
      ].find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onerror = () => {
        setError("The browser could not complete this recording.");
        setRecording(false);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "video/webm" });
        if (!blob.size) {
          setError("No recording data was captured. Check camera and microphone permissions.");
          return;
        }
        const url = URL.createObjectURL(blob);
        if (recordingUrlRef.current) URL.revokeObjectURL(recordingUrlRef.current);
        recordingUrlRef.current = url;
        setRecordingUrl(url);
        const safeTitle = (title.trim() || "ATFUN-live-session")
          .replace(/[^a-z0-9-_]+/gi, "-")
          .slice(0, 60);
        setRecordingName(safeTitle + ".webm");
        const record: LiveSessionRecord = {
          id: crypto.randomUUID(),
          title: title.trim() || "Untitled live session",
          description: description.trim(),
          createdAt: Date.now(),
          duration: Math.floor((Date.now() - startedAtRef.current) / 1000),
          size: blob.size,
        };
        setSessions((old) => {
          const next = [record, ...old].slice(0, 30);
          try {
            window.localStorage.setItem(storageKey, JSON.stringify(next));
          } catch {
            toast.error("Recording history could not be saved; download your video to keep it.");
          }
          return next;
        });
        setRecording(false);
        toast.success("Local recording is ready to download.");
      };
      recorderRef.current = recorder;
      startedAtRef.current = Date.now();
      setElapsed(0);
      recorder.start(1000);
      setRecording(true);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start recording.");
    }
  };
  const stopRecording = () => {
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  };
  const deleteSession = (id: string) => {
    const next = sessions.filter((x) => x.id !== id);
    setSessions(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      toast.error("Could not update session history.");
    }
  };
  return (
    <section className="mx-auto w-full max-w-3xl space-y-4 p-4">
      <div className="rounded-2xl bg-gradient-to-br from-red-950 via-rose-800 to-orange-500 p-5 text-white shadow-lg">
        <div className="flex items-center gap-3">
          <Link
            to="/feed"
            className="rounded-full border border-white/40 px-3 py-2"
            aria-label="Back to ATFUN"
          >
            ←
          </Link>
          <span className="text-3xl">🔴</span>
          <h1 className="text-xl font-black">ATFUN LIVE STUDIO</h1>
        </div>
        <p className="mt-2 text-sm text-rose-100">
          Prepare a live session, preview your camera and microphone, and record a video locally on
          your device.
        </p>
        <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-white/40 px-3 py-1 text-xs font-extrabold">
          <span
            className={
              "h-2 w-2 rounded-full " +
              (recording
                ? "bg-red-300 animate-pulse"
                : streamReady
                  ? "bg-green-300"
                  : "bg-white/70")
            }
          ></span>
          {recording ? "RECORDING LOCALLY" : streamReady ? "STUDIO READY" : "STUDIO OFFLINE"}
        </div>
      </div>
      <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
        <h2 className="font-extrabold">Session details</h2>
        <label className="block text-sm font-semibold">
          Session title
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={100}
            placeholder="What is this session about?"
            className="mt-1 w-full rounded-xl border border-border bg-background p-3"
          />
        </label>
        <label className="block text-sm font-semibold">
          Description
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={1000}
            rows={3}
            placeholder="Add a short introduction or run sheet…"
            className="mt-1 w-full rounded-xl border border-border bg-background p-3"
          />
        </label>
        <div className="flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={cameraEnabled}
              onChange={(e) => setCameraEnabled(e.target.checked)}
              disabled={streamReady || recording}
            />{" "}
            Camera
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={microphoneEnabled}
              onChange={(e) => setMicrophoneEnabled(e.target.checked)}
              disabled={streamReady || recording}
            />{" "}
            Microphone
          </label>
        </div>
      </div>
      <div className="space-y-3 rounded-2xl border border-border bg-card p-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-extrabold">Camera preview</h2>
          <span className="text-xs text-muted-foreground">
            {streamReady ? "Connected" : "Not connected"}
          </span>
        </div>
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="aspect-video w-full rounded-xl bg-slate-950 object-contain"
        />
        <div className="flex flex-wrap gap-2">
          {!streamReady ? (
            <button
              type="button"
              onClick={openStudio}
              disabled={busy || recording}
              className="rounded-full bg-primary px-4 py-2 font-bold text-primary-foreground disabled:opacity-50"
            >
              {busy ? "Opening…" : "Enable camera & microphone"}
            </button>
          ) : (
            <button
              type="button"
              onClick={closeStudio}
              disabled={recording}
              className="rounded-full border border-border px-4 py-2 font-bold disabled:opacity-50"
            >
              Close studio
            </button>
          )}
          {streamReady && !recording ? (
            <button
              type="button"
              onClick={startRecording}
              className="rounded-full bg-red-600 px-4 py-2 font-bold text-white"
            >
              ● Start local recording
            </button>
          ) : null}
          {recording ? (
            <button
              type="button"
              onClick={stopRecording}
              className="rounded-full bg-red-700 px-4 py-2 font-bold text-white"
            >
              ■ Stop recording · {formatDuration(elapsed)}
            </button>
          ) : null}
        </div>
        {error && (
          <p
            role="alert"
            className="rounded-lg bg-red-50 p-3 text-sm text-red-800 dark:bg-red-950/30 dark:text-red-200"
          >
            {error}
          </p>
        )}
      </div>
      {recordingUrl && (
        <div className="space-y-2 rounded-2xl border border-border bg-card p-4">
          <h2 className="font-extrabold">Your latest recording</h2>
          <video
            src={recordingUrl}
            controls
            playsInline
            className="aspect-video w-full rounded-xl bg-black"
          />
          <a
            href={recordingUrl}
            download={recordingName}
            className="inline-flex rounded-full bg-primary px-4 py-2 font-bold text-primary-foreground"
          >
            Download {recordingName}
          </a>
          <p className="text-xs text-muted-foreground">
            The recording is held temporarily in this browser. Download it before closing the page.
          </p>
        </div>
      )}
      <div className="space-y-2 rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-extrabold">Session history</h2>
          <span className="text-xs text-muted-foreground">{sessions.length} saved</span>
        </div>
        {sessions.length ? (
          sessions.map((x) => (
            <article
              key={x.id}
              className="flex items-start justify-between gap-3 border-b border-border py-3 last:border-0"
            >
              <div className="min-w-0">
                <p className="break-words font-bold">{x.title}</p>
                <p className="text-xs text-muted-foreground">
                  {new Date(x.createdAt).toLocaleString()} · {formatDuration(x.duration)} ·{" "}
                  {(x.size / 1048576).toFixed(1)} MB
                </p>
                {x.description && (
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{x.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => deleteSession(x.id)}
                className="shrink-0 text-sm font-semibold text-destructive underline"
              >
                Remove
              </button>
            </article>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">No recorded sessions yet.</p>
        )}
      </div>
      <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs leading-5 text-amber-950 dark:bg-amber-950/30 dark:text-amber-100">
        <b>Broadcasting status</b>
        <p className="mt-1">
          This studio currently provides camera preview and local video recording only. It does not
          broadcast to followers, create public live rooms, send invitations, store replays in ATFUN
          cloud storage or provide live comments/reactions. Those functions require a secure
          streaming service, server-side session controls and moderation. Ask permission before
          recording anyone, and use HTTPS.
        </p>
      </div>
    </section>
  );
}

function ATDJCenter() {
  const { userId } = Route.useRouteContext();
  const audioRefs = useRef<Array<HTMLAudioElement | null>>([null, null]);
  const objectUrls = useRef<string[]>([]);
  const [names, setNames] = useState(["", ""]);
  const [loaded, setLoaded] = useState([false, false]);
  const [playing, setPlaying] = useState([false, false]);
  const [volumes, setVolumes] = useState([1, 1]);
  const [crossfade, setCrossfade] = useState(50);
  const [masterVolume, setMasterVolume] = useState(1);
  const [syncStart, setSyncStart] = useState(false);
  const [error, setError] = useState("");
  const [cue, setCue] = useState(["", ""]);
  const [history, setHistory] = useState<string[]>([]);
  useEffect(() => {
    try {
      const raw = JSON.parse(window.localStorage.getItem("atfun_dj_history_" + userId) || "[]");
      if (Array.isArray(raw))
        setHistory(raw.filter((x): x is string => typeof x === "string").slice(0, 12));
    } catch {
      /* A damaged history must not prevent mixing. */
    }
  }, [userId]);
  const effectiveVolume = (deck: number) => {
    const fade = crossfade / 100;
    return Math.max(
      0,
      Math.min(1, (volumes[deck] ?? 0) * masterVolume * (deck === 0 ? 1 - fade : fade) * 2),
    );
  };
  useEffect(() => {
    audioRefs.current.forEach((audio, i) => {
      if (audio) audio.volume = effectiveVolume(i);
    });
  }, [crossfade, volumes, masterVolume]);
  useEffect(
    () => () => {
      audioRefs.current.forEach((audio) => {
        if (audio) {
          audio.pause();
          audio.removeAttribute("src");
          audio.load();
        }
      });
      objectUrls.current.forEach((url) => URL.revokeObjectURL(url));
    },
    [],
  );
  const loadFile = (deck: number, file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("audio/")) {
      setError("Choose a supported audio file.");
      return;
    }
    const url = URL.createObjectURL(file);
    const old = audioRefs.current[deck]?.src;
    if (old && objectUrls.current.includes(old)) {
      URL.revokeObjectURL(old);
      objectUrls.current = objectUrls.current.filter((x) => x !== old);
    }
    objectUrls.current.push(url);
    if (audioRefs.current[deck]) {
      audioRefs.current[deck]!.src = url;
      audioRefs.current[deck]!.load();
      audioRefs.current[deck]!.volume = effectiveVolume(deck);
    }
    setNames((oldNames) => oldNames.map((x, i) => (i === deck ? file.name : x)));
    setLoaded((oldLoaded) => oldLoaded.map((x, i) => (i === deck ? true : x)));
    setPlaying((oldPlaying) => oldPlaying.map((x, i) => (i === deck ? false : x)));
    setError("");
  };
  const playDeck = async (deck: number) => {
    const audio = audioRefs.current[deck];
    if (!audio || !loaded[deck]) {
      setError("Load an audio file onto this deck first.");
      return;
    }
    try {
      await audio.play();
      setPlaying((old) => old.map((x, i) => (i === deck ? true : x)));
      setError("");
    } catch {
      setError("Playback was blocked. Tap Play again and check the file format.");
    }
  };
  const pauseDeck = (deck: number) => {
    audioRefs.current[deck]?.pause();
    setPlaying((old) => old.map((x, i) => (i === deck ? false : x)));
  };
  const playBoth = async () => {
    const available = audioRefs.current.filter(
      (audio, i) => audio && loaded[i],
    ) as HTMLAudioElement[];
    if (!available.length) {
      setError("Load at least one audio file first.");
      return;
    }
    try {
      await Promise.all(available.map((audio) => audio.play()));
      setPlaying(loaded.map(Boolean));
      setError("");
    } catch {
      setError("One deck could not start. Try playing each deck separately.");
    }
  };
  const stopBoth = () => {
    audioRefs.current.forEach((audio) => {
      if (audio) {
        audio.pause();
        audio.currentTime = 0;
      }
    });
    setPlaying([false, false]);
  };
  const saveMix = () => {
    const label = names.filter(Boolean).join(" + ") || "Untitled mix";
    const next = [new Date().toLocaleString() + " — " + label, ...history].slice(0, 12);
    try {
      window.localStorage.setItem("atfun_dj_history_" + userId, JSON.stringify(next));
      setHistory(next);
      toast.success("Mix setup saved to this device.");
    } catch {
      toast.error("Could not save this mix setup.");
    }
  };
  const deckCard = (deck: number) => (
    <article className="min-w-0 space-y-3 rounded-2xl border border-border bg-card p-3" key={deck}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-black">DECK {deck + 1}</h2>
        <span
          className={
            "rounded-full px-2 py-1 text-[10px] font-extrabold " +
            (playing[deck] ? "bg-green-100 text-green-800" : "bg-muted text-muted-foreground")
          }
        >
          {playing[deck] ? "PLAYING" : loaded[deck] ? "LOADED" : "EMPTY"}
        </span>
      </div>
      <label className="flex min-h-12 cursor-pointer items-center justify-center rounded-xl border border-dashed border-border bg-muted/40 px-2 text-center text-sm font-bold">
        ＋ Load audio
        <input
          className="sr-only"
          type="file"
          accept="audio/*"
          onChange={(e) => loadFile(deck, e.target.files?.[0])}
        />
      </label>
      <p className="min-h-10 break-words text-xs text-muted-foreground">
        {names[deck] || "No track loaded"}
      </p>
      <audio
        ref={(el) => {
          audioRefs.current[deck] = el;
        }}
        controls
        preload="metadata"
        className="w-full"
        onPlay={() => setPlaying((old) => old.map((x, i) => (i === deck ? true : x)))}
        onPause={() => setPlaying((old) => old.map((x, i) => (i === deck ? false : x)))}
        onEnded={() => setPlaying((old) => old.map((x, i) => (i === deck ? false : x)))}
      />
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => void playDeck(deck)}
          className="min-h-10 flex-1 rounded-full bg-primary px-3 text-sm font-bold text-primary-foreground"
        >
          ▶ Play
        </button>
        <button
          type="button"
          onClick={() => pauseDeck(deck)}
          className="min-h-10 flex-1 rounded-full border border-border px-3 text-sm font-bold"
        >
          Ⅱ Pause
        </button>
        <button
          type="button"
          onClick={() => {
            const audio = audioRefs.current[deck];
            if (audio) audio.currentTime = 0;
            pauseDeck(deck);
          }}
          className="min-h-10 rounded-full border border-border px-3 text-sm font-bold"
        >
          ↺
        </button>
      </div>
      <label className="block text-xs font-semibold">
        Deck volume · {Math.round((volumes[deck] ?? 0) * 100)}%
        <input
          aria-label={"Deck " + (deck + 1) + " volume"}
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={volumes[deck] ?? 0}
          onChange={(e) =>
            setVolumes((old) => old.map((x, i) => (i === deck ? Number(e.target.value) : x)))
          }
          className="mt-2 w-full"
        />
      </label>
      <label className="block text-xs font-semibold">
        Cue point (optional)
        <input
          value={cue[deck] ?? ""}
          onChange={(e) => setCue((old) => old.map((x, i) => (i === deck ? e.target.value : x)))}
          placeholder="e.g. 00:32"
          maxLength={12}
          className="mt-1 w-full rounded-lg border border-border bg-background p-2"
        />
      </label>
      <button
        type="button"
        onClick={() => {
          const cueValue = cue[deck] ?? "";
          const seconds = cueValue.split(":").reduce((n, part) => n * 60 + (Number(part) || 0), 0);
          const audio = audioRefs.current[deck];
          if (!cueValue.trim() || !Number.isFinite(seconds) || seconds < 0 || !audio) {
            setError("Enter a cue time such as 00:32 after loading a track.");
            return;
          }
          audio.currentTime = seconds;
          void playDeck(deck);
        }}
        disabled={!loaded[deck]}
        className="w-full rounded-full border border-border px-3 py-2 text-xs font-bold disabled:opacity-40"
      >
        Jump to cue & play
      </button>
    </article>
  );
  return (
    <section className="mx-auto w-full max-w-3xl space-y-4 p-4">
      <header className="rounded-2xl bg-gradient-to-br from-slate-950 via-violet-950 to-fuchsia-700 p-5 text-white shadow-lg">
        <div className="flex items-center gap-3">
          <Link
            to="/feed"
            aria-label="Back to ATFUN"
            className="rounded-full border border-white/40 px-3 py-2"
          >
            ←
          </Link>
          <span className="text-3xl">🎧</span>
          <h1 className="text-2xl font-black">AT DJ</h1>
        </div>
        <p className="mt-2 text-sm text-violet-100">
          Two-deck audio mixer for practising transitions with audio files on your device.
        </p>
      </header>
      <div className="grid grid-cols-2 gap-3">
        {deckCard(0)}
        {deckCard(1)}
      </div>
      <section className="space-y-4 rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-black">CROSSFADER</h2>
          <span className="text-xs font-bold text-muted-foreground">
            {crossfade < 45 ? "DECK 1" : crossfade > 55 ? "DECK 2" : "CENTRE"}
          </span>
        </div>
        <input
          aria-label="Crossfader between deck one and deck two"
          type="range"
          min="0"
          max="100"
          value={crossfade}
          onChange={(e) => setCrossfade(Number(e.target.value))}
          className="w-full"
        />
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Deck 1 ◀</span>
          <span>Equal mix</span>
          <span>▶ Deck 2</span>
        </div>
        <label className="block text-sm font-semibold">
          Master volume · {Math.round(masterVolume * 100)}%
          <input
            aria-label="Master volume"
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={masterVolume}
            onChange={(e) => setMasterVolume(Number(e.target.value))}
            className="mt-2 w-full"
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={syncStart}
            onChange={(e) => setSyncStart(e.target.checked)}
          />{" "}
          Start both decks together
        </label>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void (syncStart ? playBoth() : playDeck(0))}
            className="min-h-11 flex-1 rounded-full bg-primary px-4 font-bold text-primary-foreground"
          >
            {syncStart ? "▶ Play both decks" : "▶ Play deck 1"}
          </button>
          <button
            type="button"
            onClick={stopBoth}
            className="min-h-11 flex-1 rounded-full border border-border px-4 font-bold"
          >
            ■ Stop & rewind both
          </button>
          <button
            type="button"
            onClick={saveMix}
            className="min-h-11 rounded-full border border-border px-4 font-bold"
          >
            Save mix setup
          </button>
        </div>
      </section>
      {error && (
        <p
          role="alert"
          className="rounded-xl bg-red-50 p-3 text-sm text-red-800 dark:bg-red-950/30 dark:text-red-200"
        >
          {error}
        </p>
      )}
      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="font-extrabold">Recent mix setups</h2>
        {history.length ? (
          <ul className="mt-2 space-y-2">
            {history.map((item, i) => (
              <li
                key={i}
                className="break-words border-b border-border py-2 text-xs text-muted-foreground"
              >
                {item}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">
            Your saved mix setups will appear here.
          </p>
        )}
      </section>
      <p className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-5 text-amber-950 dark:bg-amber-950/30 dark:text-amber-100">
        Audio files stay on this device and are not uploaded. This is a practice mixer, not a public
        DJ broadcast or an online music catalogue. Respect copyright and use audio you have
        permission to play. Keep this page open during playback.
      </p>
    </section>
  );
}

function ATGamesCenter() {
  const { userId } = Route.useRouteContext();
  type Mark = "X" | "O" | "";
  const [game, setGame] = useState<"home" | "tictactoe" | "memory" | "number">("home");
  const [board, setBoard] = useState<Mark[]>(Array(9).fill(""));
  const [turn, setTurn] = useState<Mark>("X");
  const [winner, setWinner] = useState<Mark | "draw" | null>(null);
  const [difficulty, setDifficulty] = useState<"easy" | "smart">("easy");
  const [cards, setCards] = useState<
    { id: number; face: string; open: boolean; matched: boolean }[]
  >([]);
  const [moves, setMoves] = useState(0);
  const [firstCard, setFirstCard] = useState<number | null>(null);
  const [locked, setLocked] = useState(false);
  const [secret, setSecret] = useState(0);
  const [guess, setGuess] = useState("");
  const [guessCount, setGuessCount] = useState(0);
  const [message, setMessage] = useState("");
  const [scores, setScores] = useState({ tic: 0, memory: 0, number: 0 });
  const [showScores, setShowScores] = useState(false);
  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem("atfun_games_v1_" + userId) || "{}");
      if (saved && typeof saved === "object")
        setScores({
          tic: Number(saved.tic) || 0,
          memory: Number(saved.memory) || 0,
          number: Number(saved.number) || 0,
        });
    } catch {
      /* Ignore damaged optional score data. */
    }
  }, [userId]);
  const saveScore = (key: "tic" | "memory" | "number", value: number) => {
    setScores((old) => {
      const next = { ...old, [key]: Math.max(old[key], value) };
      try {
        window.localStorage.setItem("atfun_games_v1_" + userId, JSON.stringify(next));
      } catch {
        toast.error("Could not save your game score.");
      }
      return next;
    });
  };
  const wins = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6],
  ];
  const result = (b: Mark[]) =>
    wins.some((line) => line.every((i) => b[i] === "X"))
      ? "X"
      : wins.some((line) => line.every((i) => b[i] === "O"))
        ? "O"
        : b.every(Boolean)
          ? "draw"
          : null;
  const resetTic = () => {
    setBoard(Array(9).fill(""));
    setTurn("X");
    setWinner(null);
  };
  const computerMove = (b: Mark[]) => {
    const available = b.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
    if (!available.length) return b;
    let choice = available[Math.floor(Math.random() * available.length)];
    if (difficulty === "smart") {
      for (const mark of ["O", "X"] as Mark[]) {
        const found = available.find((i) => {
          const copy = [...b];
          copy[i] = mark;
          return result(copy) === mark;
        });
        if (found !== undefined) {
          choice = found;
          break;
        }
      }
      if (available.includes(4) && !b[4]) choice = 4;
      else if (choice === undefined) choice = available[0];
    }
    if (choice === undefined) return b;
    const next = [...b];
    next[choice] = "O";
    return next;
  };
  const playCell = (i: number) => {
    if (board[i] || winner || turn !== "X") return;
    const next = [...board];
    next[i] = "X";
    const r = result(next);
    if (r) {
      setBoard(next);
      setWinner(r);
      if (r === "X") saveScore("tic", scores.tic + 1);
      return;
    }
    const after = computerMove(next);
    const end = result(after);
    setBoard(after);
    setTurn("X");
    if (end) {
      setWinner(end);
      if (end === "X") saveScore("tic", scores.tic + 1);
    }
  };
  const startMemory = () => {
    const faces = ["🍎", "🚀", "🌻", "🐼", "⚽", "🎸", "🌈", "🦁"];
    const shuffled = [...faces, ...faces]
      .sort(() => Math.random() - 0.5)
      .map((face, id) => ({ id, face, open: false, matched: false }));
    setCards(shuffled);
    setMoves(0);
    setFirstCard(null);
    setLocked(false);
    setGame("memory");
  };
  const flipCard = (id: number) => {
    if (locked) return;
    const card = cards.find((x) => x.id === id);
    if (!card || card.open || card.matched) return;
    const next = cards.map((x) => (x.id === id ? { ...x, open: true } : x));
    setCards(next);
    if (firstCard === null) {
      setFirstCard(id);
      return;
    }
    setMoves((x) => x + 1);
    setFirstCard(null);
    const first = next.find((x) => x.id === firstCard);
    if (first?.face === card.face) {
      const matched = next.map((x) => (x.face === card.face ? { ...x, matched: true } : x));
      setCards(matched);
      if (matched.every((x) => x.matched)) saveScore("memory", Math.max(1, 100 - moves - 1));
    } else {
      setLocked(true);
      window.setTimeout(() => {
        setCards((old) =>
          old.map((x) => (x.id === id || x.id === firstCard ? { ...x, open: false } : x)),
        );
        setLocked(false);
      }, 750);
    }
  };
  const startNumber = () => {
    setSecret(Math.floor(Math.random() * 100) + 1);
    setGuess("");
    setGuessCount(0);
    setMessage("I'm thinking of a number from 1 to 100.");
    setGame("number");
  };
  const submitGuess = () => {
    const n = Number(guess);
    if (!Number.isInteger(n) || n < 1 || n > 100) {
      setMessage("Enter a whole number between 1 and 100.");
      return;
    }
    const count = guessCount + 1;
    setGuessCount(count);
    if (n === secret) {
      setMessage("Correct! You found it in " + count + " guesses.");
      saveScore("number", Math.max(1, 101 - count));
    } else
      setMessage(n < secret ? "Too low — try a higher number." : "Too high — try a lower number.");
    setGuess("");
  };
  const back = () => {
    setGame("home");
    setMessage("");
  };
  return (
    <section className="mx-auto w-full max-w-3xl space-y-4 p-4">
      <header className="rounded-2xl bg-gradient-to-br from-indigo-950 via-violet-800 to-fuchsia-600 p-5 text-white shadow-lg">
        <div className="flex items-center gap-3">
          <Link
            to="/feed"
            className="rounded-full border border-white/40 px-3 py-2"
            aria-label="Back to ATFUN"
          >
            ←
          </Link>
          <span className="text-3xl">🎮</span>
          <h1 className="text-2xl font-black">AT GAMES</h1>
        </div>
        <p className="mt-2 text-sm text-violet-100">
          Play quick games, challenge yourself and keep your personal best scores.
        </p>
      </header>
      {game === "home" ? (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                resetTic();
                setGame("tictactoe");
              }}
              className="rounded-2xl border border-border bg-card p-4 text-left"
            >
              <span className="text-3xl">⭕</span>
              <h2 className="mt-2 font-black">Tic-tac-toe</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Play X against the ATFUN computer.
              </p>
            </button>
            <button
              type="button"
              onClick={startMemory}
              className="rounded-2xl border border-border bg-card p-4 text-left"
            >
              <span className="text-3xl">🧠</span>
              <h2 className="mt-2 font-black">Memory match</h2>
              <p className="mt-1 text-sm text-muted-foreground">Find all eight matching pairs.</p>
            </button>
            <button
              type="button"
              onClick={startNumber}
              className="rounded-2xl border border-border bg-card p-4 text-left"
            >
              <span className="text-3xl">🔢</span>
              <h2 className="mt-2 font-black">Number challenge</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Guess the hidden number from 1 to 100.
              </p>
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowScores((x) => !x)}
            className="w-full rounded-xl border border-border bg-card p-4 text-left font-bold"
          >
            🏆 {showScores ? "Hide" : "View"} my personal best scores
          </button>
          {showScores && (
            <div className="grid grid-cols-3 gap-2 rounded-xl border border-border bg-card p-3 text-center">
              <div>
                <b className="block text-xl">{scores.tic}</b>
                <span className="text-xs text-muted-foreground">Tic-tac-toe wins</span>
              </div>
              <div>
                <b className="block text-xl">{scores.memory}</b>
                <span className="text-xs text-muted-foreground">Memory score</span>
              </div>
              <div>
                <b className="block text-xl">{scores.number}</b>
                <span className="text-xs text-muted-foreground">Number score</span>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="space-y-4 rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-black">
              {game === "tictactoe"
                ? "Tic-tac-toe"
                : game === "memory"
                  ? "Memory match"
                  : "Number challenge"}
            </h2>
            <button
              type="button"
              onClick={back}
              className="rounded-full border border-border px-3 py-2 text-sm font-bold"
            >
              ← Games
            </button>
          </div>
          {game === "tictactoe" && (
            <>
              <div className="flex items-center justify-between gap-3">
                <label className="text-sm font-semibold">
                  Computer difficulty
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as "easy" | "smart")}
                    className="mt-1 block rounded-lg border border-border bg-background p-2"
                  >
                    <option value="easy">Easy</option>
                    <option value="smart">Smart</option>
                  </select>
                </label>
                <span className="text-sm font-bold">
                  {winner === "draw"
                    ? "It's a draw!"
                    : winner
                      ? winner === "X"
                        ? "You win!"
                        : "Computer wins!"
                      : "Your turn (X)"}
                </span>
              </div>
              <div className="mx-auto grid max-w-[330px] grid-cols-3 gap-2">
                {board.map((v, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => playCell(i)}
                    disabled={!!v || !!winner}
                    className="aspect-square rounded-xl border border-border bg-muted text-4xl font-black disabled:opacity-80"
                  >
                    {v}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={resetTic}
                className="w-full rounded-full bg-primary py-3 font-bold text-primary-foreground"
              >
                Play again
              </button>
            </>
          )}
          {game === "memory" && (
            <>
              <div className="flex justify-between text-sm">
                <b>Moves: {moves}</b>
                <b>
                  {cards.every((x) => x.matched)
                    ? "All pairs found! 🎉"
                    : cards.filter((x) => x.matched).length / 2 + " / 8 pairs"}
                </b>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {cards.map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => flipCard(card.id)}
                    disabled={card.open || card.matched || locked}
                    aria-label={card.open || card.matched ? card.face : "Hidden card"}
                    className={
                      "aspect-square rounded-xl border text-2xl sm:text-3xl " +
                      (card.matched
                        ? "border-green-500 bg-green-100"
                        : card.open
                          ? "border-primary bg-muted"
                          : "border-border bg-gradient-to-br from-indigo-700 to-violet-500 text-white")
                    }
                  >
                    {card.open || card.matched ? card.face : "?"}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={startMemory}
                className="w-full rounded-full bg-primary py-3 font-bold text-primary-foreground"
              >
                New memory game
              </button>
            </>
          )}
          {game === "number" && (
            <>
              <p className="text-sm text-muted-foreground">{message}</p>
              <label className="block text-sm font-semibold">
                Your guess
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={guess}
                  onChange={(e) => setGuess(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") submitGuess();
                  }}
                  className="mt-1 w-full rounded-xl border border-border bg-background p-3"
                  placeholder="1–100"
                />
              </label>
              <p className="text-xs text-muted-foreground">Guesses: {guessCount}</p>
              <button
                type="button"
                onClick={submitGuess}
                className="w-full rounded-full bg-primary py-3 font-bold text-primary-foreground"
              >
                Check guess
              </button>
              <button
                type="button"
                onClick={startNumber}
                className="w-full rounded-full border border-border py-2 font-bold"
              >
                New number
              </button>
            </>
          )}
        </div>
      )}
      <p className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-5 text-amber-950 dark:bg-amber-950/30 dark:text-amber-100">
        These are offline-friendly casual games. Scores are private to this account on this device;
        there are no public leaderboards, multiplayer rooms, prizes or cash betting.
      </p>
    </section>
  );
}

function ArticlesCenter() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [articleTitle, setArticleTitle] = useState("");
  const [articleFile, setArticleFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const articles = [
    { key: "bible", title: "BIBLE", icon: "✝️", description: "Bible reading and scripture study." },
    {
      key: "constitution",
      title: "CONSTITUTION",
      icon: "⚖️",
      description: "Read constitutional and governance resources.",
    },
    {
      key: "dictionary",
      title: "DICTIONARY",
      icon: "📘",
      description: "Look up words, definitions and meanings.",
    },
    { key: "quran", title: "QURAN", icon: "📖", description: "Quran reading and study resources." },
  ].sort((a, b) => a.title.localeCompare(b.title));
  const filteredArticles = articles.filter((article) =>
    `${article.title} ${article.description}`.toLowerCase().includes(search.trim().toLowerCase()),
  );

  async function submitArticle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!articleFile || !articleTitle.trim()) {
      toast.error("Enter an article title and choose a document.");
      return;
    }
    if (articleFile.size > 50 * 1024 * 1024) {
      toast.error("Documents must be 50 MB or smaller.");
      return;
    }
    setUploading(true);
    let uploadedPath: string | null = null;
    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) throw new Error("Sign in before uploading an article.");
      const safeName = articleFile.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100) || "article";
      uploadedPath = `${user.id}/articles/${crypto.randomUUID()}-${safeName}`;
      const { error } = await supabase.storage.from("media").upload(uploadedPath, articleFile, {
        contentType: articleFile.type || "application/octet-stream",
        upsert: false,
      });
      if (error) throw error;
      toast.success("Your article document was uploaded successfully.");
      setArticleTitle("");
      setArticleFile(null);
      setUploadOpen(false);
    } catch (error) {
      if (uploadedPath) await supabase.storage.from("media").remove([uploadedPath]);
      toast.error(error instanceof Error ? error.message : "Could not upload this document.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <section className="min-h-[100dvh] w-full bg-white pb-[calc(76px+env(safe-area-inset-bottom))] pt-[calc(52px+env(safe-area-inset-top))] text-black dark:bg-black dark:text-white">
      <header className="fixed inset-x-0 top-0 z-[1050] flex h-[calc(52px+env(safe-area-inset-top))] items-end border-b border-slate-300 bg-white px-3 pb-2 text-black dark:border-slate-700 dark:bg-black dark:text-white">
        <button
          type="button"
          onClick={() => void navigate({ to: "/feed" })}
          aria-label="Back"
          className="absolute bottom-2 left-3 grid size-9 place-items-center rounded-full text-black dark:text-white"
        >
          <ArrowLeft className="h-7 w-7" strokeWidth={3.2} />
        </button>
        <h1 className="w-full text-center text-lg font-black tracking-wide text-blue-700">
          ARTICLES
        </h1>
      </header>
      <div className="sticky top-[calc(52px+env(safe-area-inset-top))] z-[900] bg-white px-3 py-3 dark:bg-black">
        <div className="relative">
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="SEARCH"
            aria-label="Search articles"
            className="h-11 w-full rounded-xl border-2 border-slate-500 bg-white py-2 pl-3 pr-11 text-sm font-bold uppercase tracking-wide text-slate-950 outline-none placeholder:text-slate-700 focus-visible:ring-2 focus-visible:ring-blue-600 dark:border-slate-400"
          />
          <Search
            className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-900"
            strokeWidth={3}
            aria-hidden="true"
          />
        </div>
      </div>
      <div className="mx-auto grid w-full max-w-3xl grid-cols-1 gap-3 px-3 pb-5 sm:grid-cols-2">
        {filteredArticles.map((article) => (
          <Link
            key={article.key}
            to="/menu/$feature"
            params={{ feature: article.key }}
            className="flex min-h-24 items-center gap-4 rounded-2xl border-2 border-slate-300 bg-white p-4 text-black shadow-sm transition hover:border-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:border-slate-600 dark:bg-slate-950 dark:text-white"
          >
            <span
              className="grid h-14 w-14 shrink-0 place-items-center rounded-full border-2 border-blue-700 bg-blue-50 text-3xl dark:border-sky-300 dark:bg-slate-900"
              aria-hidden="true"
            >
              {article.icon}
            </span>
            <span className="min-w-0">
              <span className="block font-black">{article.title}</span>
              <span className="mt-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                {article.description}
              </span>
            </span>
          </Link>
        ))}
        {filteredArticles.length === 0 && (
          <p className="col-span-full py-8 text-center text-sm font-semibold text-slate-600 dark:text-slate-300">
            No articles found.
          </p>
        )}
      </div>

      <nav
        aria-label="Articles navigation"
        className="fixed inset-x-0 bottom-0 z-[1050] flex h-[calc(64px+env(safe-area-inset-bottom))] items-center justify-end border-t border-slate-300 bg-white px-4 pb-[env(safe-area-inset-bottom)] dark:border-slate-700 dark:bg-black"
      >
        <button
          type="button"
          onClick={() => setUploadOpen(true)}
          aria-label="Upload an article"
          title="Upload an article"
          className="grid size-12 place-items-center rounded-md bg-blue-700 text-white shadow-md transition hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-300"
        >
          <span className="relative grid place-items-center">
            <FilePlus2 className="h-7 w-7" strokeWidth={2.8} />
            <span className="absolute -right-1 -top-1 text-xl font-black leading-none">+</span>
          </span>
        </button>
      </nav>

      {uploadOpen && (
        <div className="fixed inset-0 z-[1200] flex items-end justify-center bg-black/60 p-3 sm:items-center">
          <form
            onSubmit={submitArticle}
            className="w-full max-w-lg space-y-4 rounded-2xl border border-slate-300 bg-white p-5 text-black shadow-2xl dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-black">UPLOAD ARTICLE</h2>
              <button
                type="button"
                onClick={() => setUploadOpen(false)}
                aria-label="Close upload form"
                className="grid size-9 place-items-center rounded-full"
              >
                <X className="h-6 w-6" strokeWidth={3} />
              </button>
            </div>
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Share a book or document you have written. Accepted formats include PDF, DOC, DOCX,
              EPUB and TXT.
            </p>
            <label className="block space-y-1 text-sm font-bold">
              ARTICLE / BOOK TITLE
              <input
                value={articleTitle}
                onChange={(event) => setArticleTitle(event.target.value)}
                required
                maxLength={160}
                placeholder="Enter the title"
                className="h-11 w-full rounded-lg border-2 border-slate-400 bg-white px-3 text-black dark:bg-black dark:text-white"
              />
            </label>
            <label className="block space-y-2 text-sm font-bold">
              CHOOSE DOCUMENT
              <input
                type="file"
                accept=".pdf,.doc,.docx,.epub,.txt,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                required
                onChange={(event) => setArticleFile(event.target.files?.[0] ?? null)}
                className="block w-full text-sm font-semibold file:mr-3 file:rounded-lg file:border-0 file:bg-blue-700 file:px-4 file:py-2 file:font-bold file:text-white"
              />
            </label>
            {articleFile && (
              <p className="break-all text-xs text-slate-600 dark:text-slate-300">
                Selected: {articleFile.name}
              </p>
            )}
            <button
              type="submit"
              disabled={uploading || !articleFile || !articleTitle.trim()}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 font-black text-white disabled:opacity-50"
            >
              <Upload className="h-5 w-5" strokeWidth={3} />
              {uploading ? "UPLOADING…" : "UPLOAD ARTICLE"}
            </button>
          </form>
        </div>
      )}
    </section>
  );
}

function MenuFeature() {
  const { feature } = Route.useParams();
  const item = features[feature];

  if (!item) {
    return (
      <section className="mx-auto w-full max-w-xl space-y-4 p-4">
        <h1 className="text-2xl font-extrabold">Menu feature not found</h1>
        <Link to="/feed" className="font-bold text-primary underline">
          Return to ATFUN
        </Link>
      </section>
    );
  }

  if (feature === "articles") return <ArticlesCenter />;
  if (feature === "advertise") return <AdvertisingCenter />;

  if (feature === "office") return <OfficeCenter />;
  if (feature === "shopping") return <ShoppingCenter />;
  if (feature === "bible") return <BibleCenter />;
  if (feature === "events") return <EventsCenter />;
  if (feature === "constitution") return <ConstitutionCenter />;
  if (feature === "support") return <SupportCenter />;
  if (feature === "dictionary") return <DictionaryCenter />;
  if (feature === "language") return <LanguageTranslationCenter />;
  if (feature === "radio") return <RadioCenter />;
  if (feature === "tv") return <LiveTVCenter />;
  if (feature === "music") return <MusicWorkspace />;
  if (feature === "news") return <NewsUpdatesCenter />;
  if (feature === "quran") return <QuranCenter />;
  if (feature === "verified") return <VerifiedBadgeCenter />;
  if (feature === "world-data") return <WorldDataCenter />;
  if (feature === "weather") return <WeatherForecastCenter />;
  if (feature === "service-center") return <ServiceCenter />;
  if (feature === "atfun-live") return <ATFUNLiveCenter />;
  if (feature === "offline") return <OfflineCenter />;
  if (feature === "at-dj") return <ATDJCenter />;
  if (feature === "at-games") return <ATGamesCenter />;

  return (
    <section className="mx-auto w-full max-w-xl space-y-4 p-4">
      <Link
        to="/feed"
        className="inline-flex min-h-10 items-center font-semibold text-primary underline"
      >
        ← Back to ATFUN
      </Link>
      <div className="rounded-2xl border-2 border-ink bg-card p-5">
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          ATFUN menu
        </p>
        <h1 className="mt-2 text-2xl font-extrabold">{item.title}</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">{item.description}</p>
        <div className="mt-5 rounded-xl border border-border bg-muted/40 p-4">
          <p className="font-semibold">Feature workspace</p>
          <p className="mt-1 text-sm text-muted-foreground">
            This section is being connected to its complete native tools from your original
            prototype.
          </p>
        </div>
        {item.destination && item.action && (
          <Link
            to={item.destination}
            className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-4 py-2 font-bold text-primary-foreground"
          >
            {item.action}
          </Link>
        )}
      </div>
    </section>
  );
}

function ConstitutionCenter() {
  return (
    <section className="mx-auto w-full max-w-xl space-y-4 p-4">
      <div className="flex items-center gap-2">
        <Link
          to="/feed"
          aria-label="Back to ATFUN"
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-border font-bold"
        >
          ←
        </Link>
        <h1 className="text-xl font-extrabold">Constitution</h1>
      </div>

      <p className="text-sm leading-6 text-muted-foreground">
        The Constitution of Kenya is an important public legal document. Use the official Kenya Law
        platform to read the current authoritative text, amendments and related legal materials.
      </p>

      <div className="space-y-3 rounded-2xl border-2 border-ink bg-card p-5">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="inline-flex size-14 shrink-0 items-center justify-center rounded-full bg-muted text-3xl"
          >
            ⚖️
          </span>
          <div>
            <h2 className="font-extrabold">Official Constitution of Kenya</h2>
            <p className="text-xs text-muted-foreground">
              Kenya Law · National Council for Law Reporting
            </p>
          </div>
        </div>
        <p className="text-sm leading-6 text-muted-foreground">
          Open the official legal resource to consult the Constitution and check for current
          versions and amendments. An internet connection is required.
        </p>
        <a
          href="https://new.kenyalaw.org/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-primary px-4 py-3 text-center font-bold text-primary-foreground"
        >
          Open Kenya Law ↗
        </a>
      </div>

      <div className="rounded-xl border border-border bg-muted/40 p-4">
        <h2 className="font-bold">Important information</h2>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          This ATFUN page is a reading shortcut, not a substitute for the official legal text or
          professional legal advice. Always check the official source for the latest authoritative
          version.
        </p>
      </div>
    </section>
  );
}

type SupportRequest = {
  id: string;
  topic: string;
  priority: string;
  subject: string;
  message: string;
  createdAt: number;
};

const supportFaqs = [
  {
    question: "How do I secure my account?",
    answer:
      "Use a unique password, keep your recovery details current, review active sessions and never share verification codes.",
  },
  {
    question: "Why are some features marked as drafts?",
    answer:
      "Some ATFUN tools currently save data on this device. Public publishing, payments and cross-device sync need connected production services.",
  },
  {
    question: "How do I report harmful content?",
    answer:
      "Use the report option on the relevant profile, post or message where available. Include clear details and avoid sharing private information publicly.",
  },
  {
    question: "How can I recover access?",
    answer:
      "Use the account recovery options shown on the sign-in screen. A local draft or device setting cannot replace the secure hosted account recovery service.",
  },
  {
    question: "Where can I get payment help?",
    answer:
      "Never send PINs, passwords or one-time codes to anyone. Payment support and transaction verification must be handled through an official connected payment provider.",
  },
];

const languagePhrasebook: Record<"en" | "sw", Record<string, string>> = {
  en: {
    hello: "Habari",
    "good morning": "Habari za asubuhi",
    "good evening": "Habari za jioni",
    "thank you": "Asante",
    please: "Tafadhali",
    "how are you?": "Hujambo?",
    "i am fine": "Sijambo",
    welcome: "Karibu",
    goodbye: "Kwaheri",
    yes: "Ndiyo",
    no: "Hapana",
    help: "Msaada",
    friend: "Rafiki",
    water: "Maji",
    school: "Shule",
    "good night": "Usiku mwema",
    sorry: "Samahani",
    congratulations: "Hongera",
  },
  sw: {
    habari: "Hello",
    "habari za asubuhi": "Good morning",
    "habari za jioni": "Good evening",
    asante: "Thank you",
    tafadhali: "Please",
    "hujambo?": "How are you?",
    sijambo: "I am fine",
    karibu: "Welcome",
    kwaheri: "Goodbye",
    ndiyo: "Yes",
    hapana: "No",
    msaada: "Help",
    rafiki: "Friend",
    maji: "Water",
    shule: "School",
    "usiku mwema": "Good night",
    samahani: "Sorry",
    hongera: "Congratulations",
  },
};

type LanguagePreferences = {
  ui: "en" | "sw" | "fr" | "ar" | "es";
  source: "en" | "sw";
  target: "en" | "sw";
};

type RadioStation = {
  name: string;
  country: string;
  flag: string;
  streamUrl: string;
};

const radioStations: RadioStation[] = [
  {
    name: "BBC World Service",
    country: "United Kingdom",
    flag: "🇬🇧",
    streamUrl: "https://stream.live.vc.bbcmedia.co.uk/bbc_world_service",
  },
  {
    name: "BBC Radio 1",
    country: "United Kingdom",
    flag: "🇬🇧",
    streamUrl: "https://stream.live.vc.bbcmedia.co.uk/bbc_radio_one",
  },
  {
    name: "Capital FM Kenya",
    country: "Kenya",
    flag: "🇰🇪",
    streamUrl: "https://icecast.kbc.co.ke/capitalfm",
  },
  {
    name: "KBC English Service",
    country: "Kenya",
    flag: "🇰🇪",
    streamUrl: "https://icecast.kbc.co.ke/english",
  },
  {
    name: "NPR",
    country: "United States",
    flag: "🇺🇸",
    streamUrl: "https://npr-ice.streamguys1.com/live.mp3",
  },
  {
    name: "WNYC",
    country: "United States",
    flag: "🇺🇸",
    streamUrl: "https://fm939.wnyc.org/wnycfm",
  },
  {
    name: "RFI English",
    country: "France",
    flag: "🇫🇷",
    streamUrl: "https://live02.rfi.fr/rfienanglais-64.mp3",
  },
  {
    name: "Deutschlandfunk",
    country: "Germany",
    flag: "🇩🇪",
    streamUrl: "https://st01.sslstream.dlf.de/dlf/01/128/mp3/stream.mp3",
  },
];

type TVChannel = { name: string; region: string; flag: string; url: string };

const tvChannels: TVChannel[] = [
  {
    name: "Al Jazeera English",
    region: "World",
    flag: "🌍",
    url: "https://www.youtube.com/@aljazeeraenglish/live",
  },
  {
    name: "ABC News Australia",
    region: "World",
    flag: "🇦🇺",
    url: "https://www.youtube.com/@abcnewsaustralia/live",
  },
  {
    name: "Africanews",
    region: "Africa",
    flag: "🌍",
    url: "https://www.youtube.com/@africanews/live",
  },
  {
    name: "ARISE News",
    region: "Africa",
    flag: "🇳🇬",
    url: "https://www.youtube.com/@ARISENewsChannel/live",
  },
  { name: "CGTN", region: "World", flag: "🇨🇳", url: "https://www.youtube.com/@CGTNOfficial/live" },
  {
    name: "Channels TV",
    region: "Africa",
    flag: "🇳🇬",
    url: "https://www.youtube.com/@channelstv/live",
  },
  {
    name: "Citizen TV",
    region: "Kenya",
    flag: "🇰🇪",
    url: "https://www.youtube.com/@CitizenTVKenya/live",
  },
  {
    name: "CNA (Channel NewsAsia)",
    region: "World",
    flag: "🇸🇬",
    url: "https://www.youtube.com/@channelnewsasia/live",
  },
  { name: "DW News", region: "World", flag: "🇩🇪", url: "https://www.youtube.com/@dwnews/live" },
  { name: "eNCA", region: "Africa", flag: "🇿🇦", url: "https://www.youtube.com/@eNCA/live" },
  {
    name: "Euronews English",
    region: "World",
    flag: "🇪🇺",
    url: "https://www.youtube.com/@euronews/live",
  },
  {
    name: "France 24 English",
    region: "World",
    flag: "🇫🇷",
    url: "https://www.youtube.com/@FRANCE24/live",
  },
  { name: "K24 TV", region: "Kenya", flag: "🇰🇪", url: "https://www.youtube.com/@K24TV/live" },
  {
    name: "KBC Channel 1",
    region: "Kenya",
    flag: "🇰🇪",
    url: "https://www.youtube.com/@KBCChannel1/live",
  },
  { name: "NASA", region: "World", flag: "🇺🇸", url: "https://www.youtube.com/@NASA/live" },
  {
    name: "NHK World-Japan",
    region: "World",
    flag: "🇯🇵",
    url: "https://www.youtube.com/@NHKWORLDJAPAN/live",
  },
  { name: "NTV Kenya", region: "Kenya", flag: "🇰🇪", url: "https://www.youtube.com/@NTVKenya/live" },
  {
    name: "SABC News",
    region: "Africa",
    flag: "🇿🇦",
    url: "https://www.youtube.com/@SABCNews/live",
  },
];

function LiveTVCenter() {
  const [region, setRegion] = useState("All");
  const [selected, setSelected] = useState<TVChannel | null>(null);
  const [videoUrl, setVideoUrl] = useState("");
  const [embedUrl, setEmbedUrl] = useState("");
  const [error, setError] = useState("");

  function selectChannel(channel: TVChannel) {
    setSelected(channel);
    setEmbedUrl("");
    setError("");
  }

  function loadVideo() {
    let parsed: URL;
    try {
      parsed = new URL(videoUrl.trim());
    } catch {
      setError("Enter a valid YouTube video URL or direct MP4/WebM stream URL.");
      return;
    }
    if (parsed.protocol !== "https:") {
      setError("For safety, use an HTTPS video URL.");
      return;
    }
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    let next = "";
    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0];
      if (id && /^[\w-]{11}$/.test(id)) next = `https://www.youtube-nocookie.com/embed/${id}`;
    } else if (host === "youtube.com" || host === "m.youtube.com" || host === "www.youtube.com") {
      const id = parsed.searchParams.get("v");
      const shorts = parsed.pathname.match(/^\/shorts\/([\w-]{11})/);
      if (id && /^[\w-]{11}$/.test(id)) next = `https://www.youtube-nocookie.com/embed/${id}`;
      else if (shorts) next = `https://www.youtube-nocookie.com/embed/${shorts[1]}`;
    }
    if (next) {
      setSelected(null);
      setEmbedUrl(next);
      setError("");
      return;
    }
    if (!/\.(mp4|webm|m3u8)(?:$|[?#])/i.test(parsed.pathname + parsed.search)) {
      setError("Use a YouTube video link or a direct MP4, WebM or HLS stream URL.");
      return;
    }
    setSelected(null);
    setEmbedUrl(parsed.toString());
    setError("");
  }

  const channels =
    region === "All" ? tvChannels : tvChannels.filter((channel) => channel.region === region);

  return (
    <section className="mx-auto w-full max-w-xl space-y-4 p-4">
      <div className="flex items-center gap-2">
        <Link
          to="/feed"
          aria-label="Back to ATFUN"
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-border font-bold"
        >
          ←
        </Link>
        <h1 className="text-xl font-extrabold">Live TV</h1>
      </div>
      <p className="text-sm leading-6 text-muted-foreground">
        Browse broadcaster channels and watch streams where the publisher permits playback. A
        channel page may not have a live programme at all times.
      </p>

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="aspect-video bg-black">
          {embedUrl ? (
            embedUrl.includes("youtube-nocookie.com") ? (
              <iframe
                title="ATFUN video player"
                src={embedUrl}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            ) : (
              <video
                key={embedUrl}
                src={embedUrl}
                controls
                playsInline
                preload="none"
                className="h-full w-full"
              />
            )
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 px-5 text-center text-white">
              <span className="text-4xl">📺</span>
              <p className="font-bold">{selected ? selected.name : "Choose a TV channel"}</p>
              <p className="text-xs text-white/70">
                The selected broadcaster opens on its official channel page.
              </p>
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 p-3">
          <span className="text-sm font-semibold">
            {selected
              ? `${selected.flag} ${selected.name}`
              : embedUrl
                ? "Custom video"
                : "ATFUN TV player"}
          </span>
          {selected ? (
            <a
              href={selected.url}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-border px-4 py-2 text-sm font-bold"
            >
              Open official channel ↗
            </a>
          ) : null}
        </div>
      </div>

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        <h2 className="font-bold">Watch a video or stream</h2>
        <label htmlFor="atfun-tv-url" className="text-sm font-medium">
          YouTube video or direct video URL
        </label>
        <input
          id="atfun-tv-url"
          type="url"
          inputMode="url"
          value={videoUrl}
          onChange={(event) => setVideoUrl(event.target.value)}
          placeholder="https://youtu.be/…"
          className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm"
        />
        <button
          type="button"
          onClick={loadVideo}
          className="min-h-11 w-full rounded-xl bg-primary px-4 py-3 font-extrabold text-primary-foreground"
        >
          Play in ATFUN
        </button>
        <p className="text-xs leading-5 text-muted-foreground">
          Only use streams you are authorised to access. Some providers disable embedding or require
          their own app.
        </p>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold">TV Channels</h2>
          <div className="flex flex-wrap gap-1">
            {["All", "Kenya", "Africa", "World"].map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setRegion(item)}
                aria-pressed={region === item}
                className={`rounded-full border px-3 py-2 text-xs font-bold ${region === item ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
        {channels.map((channel) => (
          <div
            key={channel.name}
            className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span
                aria-hidden="true"
                className="grid size-11 shrink-0 place-items-center rounded-full bg-muted text-xl"
              >
                {channel.flag}
              </span>
              <div className="min-w-0">
                <p className="truncate font-semibold">{channel.name}</p>
                <p className="text-sm text-muted-foreground">{channel.region}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => selectChannel(channel)}
              className="min-h-10 shrink-0 rounded-full border border-border px-4 text-sm font-bold"
            >
              Select
            </button>
          </div>
        ))}
      </div>
      <p className="text-xs leading-5 text-muted-foreground">
        ATFUN does not own these broadcasters or guarantee their schedules, availability, regional
        access or stream permissions.
      </p>
    </section>
  );
}

function RadioCenter() {
  const [customUrl, setCustomUrl] = useState("");
  const [streamUrl, setStreamUrl] = useState("");
  const [stationName, setStationName] = useState("");
  const [localAudioUrl, setLocalAudioUrl] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      if (localAudioUrl.startsWith("blob:")) URL.revokeObjectURL(localAudioUrl);
    };
  }, [localAudioUrl]);

  function playStation(station: RadioStation) {
    if (localAudioUrl.startsWith("blob:")) {
      URL.revokeObjectURL(localAudioUrl);
      setLocalAudioUrl("");
    }
    setError("");
    setStationName(station.name);
    setStreamUrl(station.streamUrl);
  }

  function playCustomStream() {
    let parsed: URL;
    try {
      parsed = new URL(customUrl.trim());
    } catch {
      setError("Enter a valid direct audio stream URL.");
      return;
    }
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      setError("Only HTTP and HTTPS stream URLs are supported.");
      return;
    }
    if (localAudioUrl.startsWith("blob:")) {
      URL.revokeObjectURL(localAudioUrl);
      setLocalAudioUrl("");
    }
    setError("");
    setStationName("Custom station");
    setStreamUrl(parsed.toString());
  }

  function loadAudioFile(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("audio/")) {
      setError("Choose an audio file.");
      return;
    }
    if (localAudioUrl.startsWith("blob:")) URL.revokeObjectURL(localAudioUrl);
    setStreamUrl("");
    setStationName(file.name);
    setError("");
    setLocalAudioUrl(URL.createObjectURL(file));
  }

  const activeUrl = localAudioUrl || streamUrl;

  return (
    <section className="mx-auto w-full max-w-xl space-y-4 p-4">
      <div className="flex items-center gap-2">
        <Link
          to="/feed"
          aria-label="Back to ATFUN"
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-border font-bold"
        >
          ←
        </Link>
        <h1 className="text-xl font-extrabold">Live Radio</h1>
      </div>
      <p className="text-sm leading-6 text-muted-foreground">
        Explore radio stations and listen to a direct stream. Availability depends on the
        broadcaster, region, network and supported audio format.
      </p>

      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
              Now selected
            </p>
            <p className="font-bold">{stationName || "No station selected"}</p>
          </div>
          {activeUrl ? (
            <span className="rounded-full bg-muted px-3 py-1 text-xs">Ready to play</span>
          ) : null}
        </div>
        <audio
          key={activeUrl || "empty-radio"}
          controls
          preload="none"
          src={activeUrl || undefined}
          className="w-full"
        >
          Your browser does not support audio playback.
        </audio>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <p className="text-xs text-muted-foreground">
          If a station does not start, its stream may have changed or may not permit playback in
          this browser.
        </p>
      </div>

      <div className="space-y-2">
        <h2 className="font-bold">World Radio</h2>
        {radioStations.map((station) => (
          <div
            key={station.name}
            className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span
                aria-hidden="true"
                className="grid size-11 shrink-0 place-items-center rounded-full bg-muted text-xl"
              >
                {station.flag}
              </span>
              <div className="min-w-0">
                <p className="truncate font-semibold">{station.name}</p>
                <p className="text-sm text-muted-foreground">{station.country}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => playStation(station)}
              className="min-h-10 shrink-0 rounded-full border border-border px-4 text-sm font-bold"
            >
              Play
            </button>
          </div>
        ))}
      </div>

      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        <h2 className="font-bold">Custom station</h2>
        <label htmlFor="atfun-radio-url" className="text-sm font-medium">
          Direct audio stream URL
        </label>
        <input
          id="atfun-radio-url"
          type="url"
          inputMode="url"
          value={customUrl}
          onChange={(event) => setCustomUrl(event.target.value)}
          placeholder="https://example.com/live-stream"
          className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm"
        />
        <button
          type="button"
          onClick={playCustomStream}
          className="min-h-11 w-full rounded-xl bg-primary px-4 py-3 font-extrabold text-primary-foreground"
        >
          Play custom stream
        </button>
        <label className="block text-sm font-semibold">
          Play an audio file from this device
          <input
            type="file"
            accept="audio/*"
            onChange={(event) => loadAudioFile(event.target.files?.[0])}
            className="mt-2 block w-full text-sm"
          />
        </label>
        <p className="text-xs leading-5 text-muted-foreground">
          Audio files stay on this device and are not uploaded. Radio streams are supplied by
          third-party broadcasters; ATFUN does not own or guarantee their availability.
        </p>
      </div>
    </section>
  );
}

function LanguageTranslationCenter() {
  const { userId } = Route.useRouteContext();
  const storageKey = `atfun_language_${userId}`;
  const [preferences, setPreferences] = useState<LanguagePreferences>({
    ui: "en",
    source: "en",
    target: "sw",
  });
  const [phrase, setPhrase] = useState("");
  const [result, setResult] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(
        window.localStorage.getItem(storageKey) || "{}",
      ) as Partial<LanguagePreferences>;
      setPreferences({
        ui: ["en", "sw", "fr", "ar", "es"].includes(saved.ui || "")
          ? (saved.ui as LanguagePreferences["ui"])
          : "en",
        source: saved.source === "sw" ? "sw" : "en",
        target: saved.target === "en" ? "en" : "sw",
      });
    } catch {
      toast.error("Language preferences could not be read on this device.");
    } finally {
      setLoaded(true);
    }
  }, [storageKey]);

  function persist(next: LanguagePreferences) {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
      setPreferences(next);
      return true;
    } catch {
      toast.error("Could not save your language preference on this device.");
      return false;
    }
  }

  function savePreferredLanguage() {
    if (persist(preferences)) {
      toast.success("Language preference saved. Full interface translation is not yet enabled.");
    }
  }

  function translatePhrase() {
    const clean = phrase.trim().toLocaleLowerCase();
    if (!clean) {
      toast.error("Enter a phrase first.");
      return;
    }
    const next = { ...preferences };
    persist(next);
    if (next.source === next.target) {
      setResult(phrase.trim());
      return;
    }
    setResult(
      languagePhrasebook[next.source][clean] || "This phrase is not in the offline phrasebook yet.",
    );
  }

  const commonPhrases = [
    ["Hello", "Habari"],
    ["Thank you", "Asante"],
    ["Please", "Tafadhali"],
    ["Welcome", "Karibu"],
    ["Goodbye", "Kwaheri"],
    ["Help", "Msaada"],
    ["Friend", "Rafiki"],
    ["Water", "Maji"],
  ];

  return (
    <section className="mx-auto w-full max-w-xl space-y-4 p-4">
      <div className="flex items-center gap-2">
        <Link
          to="/feed"
          aria-label="Back to ATFUN"
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-border font-bold"
        >
          ←
        </Link>
        <h1 className="text-xl font-extrabold">Language &amp; Translation Center</h1>
      </div>
      <p className="text-sm leading-6 text-muted-foreground">
        Choose your preferred language and use the small offline English–Kiswahili phrasebook.
      </p>

      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        <h2 className="font-bold">Preferred app language</h2>
        <p className="text-sm text-muted-foreground">
          This saves your preference. Most of ATFUN’s interface is currently available in English.
        </p>
        <label htmlFor="atfun-ui-language" className="sr-only">
          Preferred app language
        </label>
        <select
          id="atfun-ui-language"
          value={preferences.ui}
          disabled={!loaded}
          onChange={(event) =>
            setPreferences((current) => ({
              ...current,
              ui: event.target.value as LanguagePreferences["ui"],
            }))
          }
          className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm"
        >
          <option value="en">English</option>
          <option value="sw">Kiswahili</option>
          <option value="fr">Français</option>
          <option value="ar">العربية</option>
          <option value="es">Español</option>
        </select>
        <button
          type="button"
          onClick={savePreferredLanguage}
          disabled={!loaded}
          className="min-h-11 w-full rounded-xl bg-primary px-4 py-3 font-extrabold text-primary-foreground disabled:opacity-50"
        >
          Save language preference
        </button>
      </div>

      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        <h2 className="font-bold">Quick phrase translator</h2>
        <div className="flex items-center gap-2">
          <label className="min-w-0 flex-1">
            <span className="mb-1 block text-xs text-muted-foreground">From</span>
            <select
              value={preferences.source}
              onChange={(event) => {
                setPreferences((current) => ({
                  ...current,
                  source: event.target.value as "en" | "sw",
                }));
                setResult(null);
              }}
              className="w-full rounded-xl border border-border bg-background px-2 py-3 text-sm"
            >
              <option value="en">English</option>
              <option value="sw">Kiswahili</option>
            </select>
          </label>
          <span aria-hidden="true" className="pt-5">
            →
          </span>
          <label className="min-w-0 flex-1">
            <span className="mb-1 block text-xs text-muted-foreground">To</span>
            <select
              value={preferences.target}
              onChange={(event) => {
                setPreferences((current) => ({
                  ...current,
                  target: event.target.value as "en" | "sw",
                }));
                setResult(null);
              }}
              className="w-full rounded-xl border border-border bg-background px-2 py-3 text-sm"
            >
              <option value="sw">Kiswahili</option>
              <option value="en">English</option>
            </select>
          </label>
        </div>
        <label htmlFor="atfun-language-phrase" className="sr-only">
          Phrase to translate
        </label>
        <textarea
          id="atfun-language-phrase"
          rows={3}
          maxLength={300}
          value={phrase}
          onChange={(event) => setPhrase(event.target.value)}
          placeholder="Type a short phrase…"
          className="w-full rounded-xl border border-border bg-background px-3 py-3 text-sm"
        />
        <button
          type="button"
          onClick={translatePhrase}
          className="min-h-11 w-full rounded-xl bg-primary px-4 py-3 font-extrabold text-primary-foreground"
        >
          Translate offline
        </button>
        <div
          className="min-h-12 rounded-xl border border-border bg-muted/40 p-3 text-sm"
          aria-live="polite"
        >
          {result ?? "Your translation will appear here."}
        </div>
        <p className="text-xs leading-5 text-muted-foreground">
          This built-in phrasebook recognises common phrases only. Full or other-language
          translation requires a connected translation service and internet access.
        </p>
      </div>

      <div className="rounded-xl border border-border bg-card p-4">
        <h2 className="font-bold">Common phrases</h2>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {commonPhrases.map(([english, kiswahili]) => (
            <div key={english} className="rounded-lg bg-muted/50 p-3">
              <p className="font-semibold">{english}</p>
              <p className="text-sm text-muted-foreground">{kiswahili}</p>
            </div>
          ))}
        </div>
      </div>
      <p className="text-xs leading-5 text-muted-foreground">
        Language preferences are saved locally for this account on this device. Saving a language
        does not yet translate every ATFUN screen.
      </p>
    </section>
  );
}

function SupportCenter() {
  const { userId } = Route.useRouteContext();
  const storageKey = `atfun_support_tickets_${userId}`;
  const [requests, setRequests] = useState<SupportRequest[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [topic, setTopic] = useState("Account access");
  const [priority, setPriority] = useState("Normal");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(window.localStorage.getItem(storageKey) || "[]");
      setRequests(
        Array.isArray(saved)
          ? saved.filter((entry): entry is SupportRequest =>
              Boolean(
                entry &&
                typeof entry === "object" &&
                typeof entry.id === "string" &&
                typeof entry.subject === "string" &&
                typeof entry.message === "string",
              ),
            )
          : [],
      );
    } catch {
      toast.error("Saved support requests could not be read on this device.");
    } finally {
      setLoaded(true);
    }
  }, [storageKey]);

  function saveRequests(next: SupportRequest[]) {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next.slice(0, 50)));
      setRequests(next.slice(0, 50));
      return true;
    } catch {
      toast.error("Could not save your request on this device. Check available storage.");
      return false;
    }
  }

  function createRequest() {
    const cleanSubject = subject.trim().slice(0, 90);
    const cleanMessage = message.trim().slice(0, 1600);
    if (!cleanSubject || !cleanMessage) {
      toast.error("Add a short subject and describe what happened.");
      return;
    }
    const request: SupportRequest = {
      id: `LOCAL-${Date.now().toString(36).toUpperCase()}`,
      topic,
      priority,
      subject: cleanSubject,
      message: cleanMessage,
      createdAt: Date.now(),
    };
    if (saveRequests([request, ...requests])) {
      setSubject("");
      setMessage("");
      setTopic("Account access");
      setPriority("Normal");
      toast.success("Support request saved on this device.");
    }
  }

  function deleteRequest(id: string) {
    if (saveRequests(requests.filter((request) => request.id !== id))) {
      toast.success("Saved request deleted.");
    }
  }

  const field =
    "mt-1 w-full rounded-xl border border-border bg-background px-3 py-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary";
  const label = "block text-sm font-semibold text-foreground";

  if (!loaded) {
    return <section className="mx-auto w-full max-w-xl p-4">Loading Help Center…</section>;
  }

  return (
    <section className="mx-auto w-full max-w-xl space-y-5 p-4">
      <div className="flex items-center gap-2">
        <Link
          to="/feed"
          aria-label="Back to ATFUN"
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-border font-bold"
        >
          ←
        </Link>
        <h1 className="text-xl font-extrabold">Customer Support &amp; Help Center</h1>
      </div>

      <p className="text-sm leading-6 text-muted-foreground">
        Find guidance, prepare a support request and keep a record of issues.
      </p>

      <div className="rounded-xl border border-border border-l-4 border-l-primary bg-card p-4">
        <h2 className="font-extrabold">ATFUN Help Desk</h2>
        <p className="mt-1 text-sm leading-5 text-muted-foreground">
          Protect your account: ATFUN support will never need your password, PIN or one-time
          verification code.
        </p>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-extrabold">Frequently asked questions</h2>
        {supportFaqs.map((faq) => (
          <details key={faq.question} className="rounded-xl border border-border bg-card p-4">
            <summary className="cursor-pointer font-bold">{faq.question}</summary>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">{faq.answer}</p>
          </details>
        ))}
      </div>

      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        <h2 className="text-lg font-extrabold">Create a support request</h2>
        <label className={label} htmlFor="support-topic">
          What do you need help with?
        </label>
        <select
          id="support-topic"
          className={field}
          value={topic}
          onChange={(event) => setTopic(event.target.value)}
        >
          {[
            "Account access",
            "Safety or harassment",
            "Privacy and security",
            "Payments and billing",
            "Marketplace or orders",
            "Business or creator tools",
            "Bug or technical problem",
            "Other",
          ].map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>

        <label className={label} htmlFor="support-priority">
          Priority
        </label>
        <select
          id="support-priority"
          className={field}
          value={priority}
          onChange={(event) => setPriority(event.target.value)}
        >
          <option>Normal</option>
          <option>High</option>
          <option>Urgent — account safety</option>
        </select>

        <label className={label} htmlFor="support-subject">
          Short subject
        </label>
        <input
          id="support-subject"
          className={field}
          maxLength={90}
          placeholder="Summarise the issue"
          value={subject}
          onChange={(event) => setSubject(event.target.value)}
        />

        <label className={label} htmlFor="support-message">
          Describe what happened
        </label>
        <textarea
          id="support-message"
          className={field}
          rows={5}
          maxLength={1600}
          placeholder="Include steps to reproduce the issue. Do not include passwords, PINs or verification codes."
          value={message}
          onChange={(event) => setMessage(event.target.value)}
        />

        <button
          type="button"
          onClick={createRequest}
          className="min-h-11 w-full rounded-xl bg-primary px-4 py-3 font-extrabold text-primary-foreground"
        >
          Save support request
        </button>
        <p className="text-xs leading-5 text-muted-foreground">
          Requests are saved locally as drafts on this device. They are not sent to a live support
          team and do not receive a real ticket response yet.
        </p>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-extrabold">Your saved requests ({requests.length})</h2>
        {requests.length ? (
          requests.map((request) => (
            <article
              key={request.id}
              className="space-y-2 rounded-xl border border-border bg-card p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-bold">{request.subject}</h3>
                <span className="shrink-0 rounded-full border border-border px-3 py-1 text-xs font-bold">
                  {request.priority}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {request.topic} · {new Date(request.createdAt).toLocaleString()}
              </p>
              <p className="whitespace-pre-wrap break-words text-sm leading-6">{request.message}</p>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-muted-foreground">Local draft · {request.id}</span>
                <button
                  type="button"
                  onClick={() => deleteRequest(request.id)}
                  className="min-h-9 rounded-full border border-border px-3 text-xs font-bold"
                >
                  Delete
                </button>
              </div>
            </article>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">No saved support requests yet.</p>
        )}
      </div>
    </section>
  );
}

const offlineDictionary: Record<string, string> = {
  app: "A software application designed to perform tasks.",
  create: "To bring something into existence.",
  discover: "To find or learn something for the first time.",
  connect: "To join or link together.",
  privacy: "The right to keep personal information and activities protected.",
  community: "A group of people connected by shared interests or place.",
  algorithm: "A set of instructions used to solve a problem or perform a task.",
  database: "An organised collection of information stored electronically.",
  secure: "Protected against danger or unauthorised access.",
  social: "Relating to interaction and relationships between people.",
  innovation: "A new idea, method or product.",
  moderation: "Reviewing content or behaviour to help keep a community safe.",
};

type DictionaryWordResult = {
  word: string;
  lang?: string;
  lang_code?: string;
  pos?: string;
  senses?: { glosses?: string[]; examples?: { text?: string }[] }[];
  sounds?: { ipa?: string; audio?: string; audio_file?: string; tags?: string[] }[];
};

type DictionaryIllustration = {
  title: string;
  thumb: string;
  page: string;
  license?: string;
  artist?: string;
};

function DictionaryCenter() {
  const { userId } = Route.useRouteContext();
  const storageKey = `atfun_dictionary_v2_${userId}`;
  const [word, setWord] = useState("");
  const [searchedWord, setSearchedWord] = useState("");
  const [entries, setEntries] = useState<DictionaryWordResult[]>([]);
  const [matches, setMatches] = useState<string[]>([]);
  const [illustrations, setIllustrations] = useState<DictionaryIllustration[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [activeLetter, setActiveLetter] = useState("A");
  const [activePrefix, setActivePrefix] = useState("A");
  const [prefixInput, setPrefixInput] = useState("A");
  const [mode, setMode] = useState<"search" | "browse">("search");
  const [loading, setLoading] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem(storageKey) || "{}");
      setRecent(
        Array.isArray(saved.recent)
          ? saved.recent.filter((x: unknown) => typeof x === "string").slice(0, 30)
          : [],
      );
      setFavorites(
        Array.isArray(saved.favorites)
          ? saved.favorites.filter((x: unknown) => typeof x === "string").slice(0, 200)
          : [],
      );
    } catch {
      toast.error("Saved dictionary words could not be loaded.");
    } finally {
      setLoaded(true);
    }
  }, [storageKey]);

  function persist(nextRecent: string[], nextFavorites: string[]) {
    try {
      window.localStorage.setItem(
        storageKey,
        JSON.stringify({ recent: nextRecent, favorites: nextFavorites }),
      );
      setRecent(nextRecent);
      setFavorites(nextFavorites);
      return true;
    } catch {
      toast.error("Could not save dictionary lists on this device.");
      return false;
    }
  }

  async function loadIllustrations(term: string) {
    setImageLoading(true);
    setIllustrations([]);
    try {
      const params = new URLSearchParams({
        action: "query",
        generator: "search",
        gsrsearch: `filetype:bitmap ${term}`,
        gsrnamespace: "6",
        gsrlimit: "6",
        prop: "imageinfo",
        iiprop: "url|extmetadata",
        iiurlwidth: "640",
        format: "json",
        origin: "*",
      });
      const response = await fetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`);
      if (!response.ok) throw new Error("Image search unavailable");
      const data = await response.json();
      const pages = Object.values(data?.query?.pages || {}) as any[];
      const found = pages.flatMap((page) => {
        const info = page.imageinfo?.[0];
        if (!info?.thumburl && !info?.url) return [];
        const meta = info.extmetadata || {};
        const license = meta.LicenseShortName?.value
          ? String(meta.LicenseShortName.value).replace(/<[^>]*>/g, "")
          : undefined;
        const artist = meta.Artist?.value
          ? String(meta.Artist.value)
              .replace(/<[^>]*>/g, "")
              .slice(0, 180)
          : undefined;
        return [
          {
            title: String(page.title || "Wikimedia Commons image").replace(/^File:/, ""),
            thumb: info.thumburl || info.url,
            page: info.descriptionurl || "https://commons.wikimedia.org/",
            ...(license ? { license } : {}),
            ...(artist ? { artist } : {}),
          },
        ];
      });
      setIllustrations(found);
    } catch {
      setIllustrations([]);
    } finally {
      setImageLoading(false);
    }
  }

  async function lookup(value = word) {
    const clean = value.trim().replace(/\s+/g, " ");
    if (!clean || clean.length > 80) {
      toast.error("Enter a word or short phrase (up to 80 characters).");
      return;
    }
    setMode("search");
    setWord(clean);
    setSearchedWord(clean);
    setLoading(true);
    setError("");
    setEntries([]);
    setMatches([]);
    setIllustrations([]);
    try {
      const response = await fetch(
        `https://api.wiktapi.dev/v1/en/word/${encodeURIComponent(clean)}`,
      );
      if (!response.ok)
        throw new Error(
          response.status === 404
            ? "No English entry was found for this spelling."
            : "The global dictionary service is temporarily unavailable.",
        );
      const data = await response.json();
      const rawEntries = Array.isArray(data)
        ? data
        : Array.isArray(data?.entries)
          ? data.entries
          : [];
      const englishEntries = rawEntries.filter((entry: any) => {
        const label = String(entry.lang || "")
          .trim()
          .toLowerCase();
        const code = String(entry.lang_code || "")
          .trim()
          .toLowerCase();
        return (!label && !code) || label === "english" || code === "en";
      });
      const normalized = englishEntries.map((entry: any) => ({
        word: String(entry.word || clean),
        lang: entry.lang,
        lang_code: entry.lang_code,
        pos: entry.pos,
        senses: Array.isArray(entry.senses) ? entry.senses : [],
        sounds: Array.isArray(entry.sounds) ? entry.sounds : [],
      })) as DictionaryWordResult[];
      if (!normalized.length) throw new Error("No definition was found. Try another spelling.");
      setEntries(normalized);
      const nextRecent = [
        clean,
        ...recent.filter((item) => item.toLowerCase() !== clean.toLowerCase()),
      ].slice(0, 30);
      persist(nextRecent, favorites);
      void loadIllustrations(clean);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not look up this word. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function browsePrefix(prefix: string) {
    const clean = prefix
      .trim()
      .toLocaleLowerCase()
      .replace(/[^a-z]/g, "")
      .slice(0, 12);
    if (!clean) return;
    const firstLetter = clean[0];
    if (!firstLetter) return;
    setMode("browse");
    setActiveLetter(firstLetter.toUpperCase());
    setActivePrefix(clean);
    setPrefixInput(clean);
    setLoading(true);
    setError("");
    setMatches([]);
    setEntries([]);
    setSearchedWord("");
    try {
      const response = await fetch(
        `https://api.wiktapi.dev/v1/en/search?q=${encodeURIComponent(clean)}`,
      );
      if (!response.ok) throw new Error("Alphabetical browsing is temporarily unavailable.");
      const data = await response.json();
      const raw: unknown[] = Array.isArray(data)
        ? data
        : data?.results || data?.words || data?.entries || data?.items || [];
      const words = raw
        .map((item: unknown): unknown => {
          if (typeof item === "string") return item;
          if (!item || typeof item !== "object") return null;
          const entry = item as Record<string, unknown>;
          return entry["word"] ?? entry["title"] ?? entry["name"];
        })
        .filter(
          (item: unknown): item is string =>
            typeof item === "string" &&
            item.length > 0 &&
            item.toLocaleLowerCase().startsWith(clean),
        );
      const sorted = [...new Set(words)].sort((a, b) =>
        a.localeCompare(b, undefined, { sensitivity: "base" }),
      );
      setMatches(sorted.slice(0, 50));
      if (!sorted.length)
        setError(`No English words were returned beginning with “${clean}”. Try a shorter prefix.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load this word group.");
    } finally {
      setLoading(false);
    }
  }

  async function browseLetter(letter: string) {
    await browsePrefix(letter);
  }

  function toggleFavorite(value: string) {
    const clean = value.trim();
    const next = favorites.some((item) => item.toLowerCase() === clean.toLowerCase())
      ? favorites.filter((item) => item.toLowerCase() !== clean.toLowerCase())
      : [clean, ...favorites].slice(0, 200);
    persist(recent, next);
  }

  if (!loaded) return <section className="p-4">Loading English dictionary…</section>;
  const isFavorite = (value: string) =>
    favorites.some((item) => item.toLowerCase() === value.toLowerCase());

  return (
    <section className="mx-auto w-full max-w-3xl space-y-4 p-4">
      <div className="flex items-center gap-2">
        <Link
          to="/feed"
          aria-label="Back to ATFUN"
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-border font-bold"
        >
          ←
        </Link>
        <div>
          <h1 className="text-xl font-extrabold">ATFUN English Dictionary</h1>
          <p className="text-xs text-muted-foreground">
            English words, meanings, pronunciation, examples and illustrations
          </p>
        </div>
      </div>

      <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
        <label htmlFor="atfun-dictionary-word" className="block text-sm font-bold">
          Search an English word
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="atfun-dictionary-word"
            value={word}
            onChange={(event) => setWord(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") void lookup();
            }}
            maxLength={80}
            autoComplete="off"
            placeholder="Search an English word…"
            className="min-h-11 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-sm"
          />
          <button
            type="button"
            onClick={() => void lookup()}
            disabled={loading}
            className="min-h-11 rounded-xl bg-primary px-5 font-extrabold text-primary-foreground disabled:opacity-50"
          >
            {loading ? "Searching…" : "Search"}
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setMode("search");
              setSearchedWord("");
              setEntries([]);
              setError("");
            }}
            className={`min-h-9 rounded-full border px-3 text-xs font-bold ${mode === "search" ? "border-primary bg-primary/10" : "border-border"}`}
          >
            Word search
          </button>
          <button
            type="button"
            onClick={() => void browseLetter(activeLetter)}
            className={`min-h-9 rounded-full border px-3 text-xs font-bold ${mode === "browse" ? "border-primary bg-primary/10" : "border-border"}`}
          >
            Browse A–Z
          </button>
        </div>
      </div>

      <div className="space-y-2 rounded-2xl border border-border bg-card p-4">
        <h2 className="font-extrabold">Browse alphabetically</h2>
        <div className="grid grid-cols-7 gap-1.5 sm:grid-cols-13">
          {"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((letter) => (
            <button
              key={letter}
              type="button"
              onClick={() => void browseLetter(letter)}
              aria-pressed={mode === "browse" && activeLetter === letter}
              className={`min-h-10 rounded-lg border text-sm font-extrabold ${mode === "browse" && activeLetter === letter ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background"}`}
            >
              {letter}
            </button>
          ))}
        </div>
        <div className="mt-3 space-y-2 border-t border-border pt-3">
          <label htmlFor="dictionary-prefix" className="block text-sm font-bold">
            Narrow this list by starting letters
          </label>
          <div className="flex gap-2">
            <input
              id="dictionary-prefix"
              value={prefixInput}
              onChange={(event) =>
                setPrefixInput(event.target.value.replace(/[^a-z]/gi, "").slice(0, 12))
              }
              onKeyDown={(event) => {
                if (event.key === "Enter") void browsePrefix(prefixInput);
              }}
              maxLength={12}
              placeholder="e.g. pre, trans, bio"
              className="min-h-10 min-w-0 flex-1 rounded-lg border border-border bg-background px-3 text-sm"
            />
            <button
              type="button"
              onClick={() => void browsePrefix(prefixInput)}
              disabled={loading || !prefixInput.trim()}
              className="min-h-10 rounded-lg bg-primary px-3 text-xs font-bold text-primary-foreground disabled:opacity-50"
            >
              Explore
            </button>
          </div>
          {mode === "browse" ? (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-muted-foreground">
                Current group: <b className="text-foreground">{activePrefix.toUpperCase()}</b>
              </span>
              {activePrefix.length > 1 ? (
                <button
                  type="button"
                  onClick={() => void browsePrefix(activePrefix.slice(0, -1))}
                  className="rounded-full border border-border px-3 py-1.5 font-bold"
                >
                  ← Broader group
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => void browsePrefix(activeLetter)}
                className="rounded-full border border-border px-3 py-1.5 font-bold"
              >
                Reset to {activeLetter}
              </button>
            </div>
          ) : null}
          {mode === "browse" && activePrefix.length < 12 ? (
            <div className="flex flex-wrap gap-1.5">
              <span className="w-full text-xs text-muted-foreground">
                Explore a narrower group:
              </span>
              {"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((letter) => (
                <button
                  key={letter}
                  type="button"
                  onClick={() => void browsePrefix(activePrefix + letter.toLowerCase())}
                  disabled={loading}
                  className="size-8 rounded-md border border-border text-xs font-bold hover:bg-muted disabled:opacity-40"
                >
                  {letter}
                </button>
              ))}
            </div>
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground">
          Choose a letter, then narrow the prefix to explore more words than fit in the first
          results list.
        </p>
      </div>

      {loading ? (
        <div className="rounded-xl border border-border bg-muted/30 p-4 text-sm" role="status">
          Searching the English dictionary…
        </div>
      ) : null}
      {error ? (
        <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-4 text-sm text-foreground">
          {error}
        </div>
      ) : null}

      {mode === "browse" && matches.length > 0 ? (
        <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-extrabold">Words beginning with {activePrefix.toUpperCase()}</h2>
            <span className="text-xs text-muted-foreground">
              {matches.length} results shown · up to 50 per prefix
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {matches.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => void lookup(item)}
                className="flex min-h-11 items-center justify-between gap-2 rounded-xl border border-border px-3 py-2 text-left text-sm font-semibold hover:bg-muted/50"
              >
                <span>{item}</span>
                <span className="text-primary">Look up →</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {entries.length > 0 ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-card p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Dictionary entry
                </p>
                <h2 className="mt-1 break-words text-2xl font-black">{searchedWord}</h2>
              </div>
              <button
                type="button"
                onClick={() => toggleFavorite(searchedWord)}
                aria-pressed={isFavorite(searchedWord)}
                className="min-h-10 shrink-0 rounded-full border border-border px-3 text-sm font-bold"
              >
                {isFavorite(searchedWord) ? "★ Saved" : "☆ Save"}
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {entries.map((entry, index) => (
                <span
                  key={`${entry.lang_code || entry.lang || "lang"}-${index}`}
                  className="rounded-full bg-muted px-3 py-1 text-xs font-semibold"
                >
                  {entry.lang || entry.lang_code || "Language"}
                  {entry.pos ? ` · ${entry.pos}` : ""}
                </span>
              ))}
            </div>
          </div>
          {entries.map((entry, index) => {
            const definitions = (entry.senses || []).flatMap((sense) =>
              (sense.glosses || []).map((gloss) => ({ gloss, example: sense.examples?.[0]?.text })),
            );
            const pronunciations = (entry.sounds || [])
              .map((sound) => {
                const rawAudio = String(sound.audio || sound.audio_file || "").trim();
                const audioUrl = rawAudio.startsWith("//")
                  ? `https:${rawAudio}`
                  : /^https:\/\//i.test(rawAudio)
                    ? rawAudio
                    : rawAudio
                      ? `https://commons.wikimedia.org/wiki/Special:Redirect/file/${encodeURIComponent(rawAudio.replace(/^File:/i, ""))}`
                      : "";
                return { ...sound, audioUrl };
              })
              .filter(
                (sound, soundIndex, all) =>
                  (sound.ipa || sound.audioUrl) &&
                  all.findIndex(
                    (item) => item.ipa === sound.ipa && item.audioUrl === sound.audioUrl,
                  ) === soundIndex,
              );
            return (
              <article
                key={`${entry.lang_code || entry.lang || "entry"}-${index}`}
                className="space-y-3 rounded-2xl border border-border bg-card p-4"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-extrabold">
                    {entry.lang || entry.lang_code || "Word entry"}{" "}
                    {entry.pos ? (
                      <span className="font-medium text-muted-foreground">· {entry.pos}</span>
                    ) : null}
                  </h3>
                </div>
                {pronunciations.length ? (
                  <section
                    className="space-y-2 rounded-xl bg-muted/40 p-3"
                    aria-label={`Pronunciation options for ${searchedWord}`}
                  >
                    <h4 className="text-xs font-extrabold uppercase tracking-wide text-muted-foreground">
                      Pronunciation
                    </h4>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {pronunciations.map((sound, soundIndex) => (
                        <div
                          key={`${sound.ipa || "audio"}-${soundIndex}`}
                          className="min-w-0 rounded-lg border border-border bg-card p-3"
                        >
                          {sound.ipa ? (
                            <p
                              className="break-words font-mono text-base font-bold"
                              aria-label="International Phonetic Alphabet transcription"
                            >
                              {sound.ipa}
                            </p>
                          ) : (
                            <p className="text-xs text-muted-foreground">Audio pronunciation</p>
                          )}
                          {sound.tags?.length ? (
                            <p className="mt-1 text-xs text-muted-foreground">
                              {sound.tags.join(" · ")}
                            </p>
                          ) : null}
                          {sound.audioUrl ? (
                            <audio
                              controls
                              preload="none"
                              className="mt-2 w-full"
                              src={sound.audioUrl}
                              aria-label={`Play pronunciation ${soundIndex + 1} of ${searchedWord}`}
                            />
                          ) : null}
                        </div>
                      ))}
                    </div>
                  </section>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Pronunciation or audio is not available for this entry yet.
                  </p>
                )}
                {definitions.length ? (
                  <ol className="list-decimal space-y-3 pl-5">
                    {definitions.map((item, defIndex) => (
                      <li key={defIndex} className="text-sm leading-6">
                        <p>{item.gloss}</p>
                        {item.example ? (
                          <p className="mt-1 text-xs italic text-muted-foreground">
                            Example: {item.example}
                          </p>
                        ) : null}
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No definition text is available in this entry yet.
                  </p>
                )}
              </article>
            );
          })}
          <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-extrabold">Illustrations</h3>
              <span className="text-xs text-muted-foreground">Wikimedia Commons</span>
            </div>
            {imageLoading ? (
              <p className="text-sm text-muted-foreground">Looking for relevant pictures…</p>
            ) : null}
            {!imageLoading && illustrations.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No suitable illustration was found for this word. Not every word has a picture.
              </p>
            ) : null}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {illustrations.map((item) => (
                <a
                  key={item.page}
                  href={item.page}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="overflow-hidden rounded-xl border border-border"
                >
                  <img
                    src={item.thumb}
                    alt={`Illustration for ${searchedWord}: ${item.title}`}
                    loading="lazy"
                    className="h-44 w-full bg-muted object-contain"
                  />
                  <div className="space-y-1 p-3">
                    <p className="line-clamp-2 text-xs font-semibold">{item.title}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {[item.license, item.artist].filter(Boolean).join(" · ") ||
                        "Open image source for licence and creator details"}
                    </p>
                  </div>
                </a>
              ))}
            </div>
          </div>
          <p className="text-xs leading-5 text-muted-foreground">
            English dictionary text is sourced from the English Wiktionary through WiktApi and is
            community maintained. Check the source for full context and licence information.
          </p>
        </div>
      ) : null}

      {favorites.length > 0 ? (
        <div className="space-y-2 rounded-xl border border-border bg-card p-4">
          <h2 className="font-bold">★ Favourite words</h2>
          <div className="flex flex-wrap gap-2">
            {favorites.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => void lookup(item)}
                className="min-h-9 rounded-full border border-border px-3 py-2 text-sm font-semibold"
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {recent.length > 0 ? (
        <div className="space-y-2 rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-bold">Recent searches</h2>
            <button
              type="button"
              onClick={() => persist([], favorites)}
              className="text-xs font-bold text-primary underline"
            >
              Clear history
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {recent.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => void lookup(item)}
                className="min-h-9 rounded-full border border-border px-3 py-2 text-sm"
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <p className="text-xs leading-5 text-muted-foreground">
        The English collection expands as its source is updated. Alphabetical browsing currently
        shows up to 50 matching words per letter; new and specialist terms may appear as the source
        adds them.
      </p>
    </section>
  );
}
type EducationLesson = {
  id: string;
  track: string;
  title: string;
  minutes: number;
  body: string;
  question: string;
  options: string[];
  answer: number;
  explanation: string;
};
const educationLessons: EducationLesson[] = [
  {
    id: "study",
    track: "Study skills",
    title: "Planning a study session",
    minutes: 5,
    body: "Choose one clear learning goal. Break it into small tasks, gather the materials you need, and study in a quiet place. After a focused session, take a short break and review what you learned.",
    question: "What is a useful first step before studying?",
    options: ["Choose one clear goal", "Open many unrelated apps", "Skip preparation"],
    answer: 0,
    explanation: "A clear goal helps you focus and decide what to do first.",
  },
  {
    id: "digital",
    track: "Digital skills",
    title: "Staying safe online",
    minutes: 6,
    body: "Use strong, unique passwords and never share verification codes. Check website addresses before signing in. Think carefully before posting personal information, and tell a trusted adult if someone online makes you uncomfortable.",
    question: "What should you do with a sign-in verification code?",
    options: ["Share it with a stranger", "Keep it private", "Post it publicly"],
    answer: 1,
    explanation: "Verification codes are private and should never be shared.",
  },
  {
    id: "business",
    track: "Business basics",
    title: "Understanding a simple budget",
    minutes: 7,
    body: "A budget is a plan for money coming in and money going out. List expected income, group expenses into needs and wants, and compare the totals. A budget helps people make informed choices and plan ahead.",
    question: "What does a budget help you do?",
    options: ["Plan income and spending", "Guarantee profit", "Avoid keeping records"],
    answer: 0,
    explanation: "A budget is a plan that helps track and organise income and expenses.",
  },
  {
    id: "coding",
    track: "Technology",
    title: "What is an algorithm?",
    minutes: 5,
    body: "An algorithm is a clear sequence of steps for solving a problem or completing a task. Everyday examples include a recipe or directions. In programming, algorithms help computers process instructions in an organised way.",
    question: "Which is an example of an algorithm?",
    options: [
      "A random collection of words",
      "A recipe with ordered steps",
      "A picture with no instructions",
    ],
    answer: 1,
    explanation: "A recipe gives an ordered sequence of steps to reach a result.",
  },
  {
    id: "math-fractions",
    track: "Mathematics",
    title: "Fractions in everyday life",
    minutes: 7,
    body: "A fraction represents part of a whole. The denominator tells how many equal parts make the whole, while the numerator tells how many parts are being considered. For example, 1/2 means one of two equal parts.",
    question: "In the fraction 3/4, what does 4 represent?",
    options: ["The numerator", "The denominator", "The number of wholes"],
    answer: 1,
    explanation: "The denominator is the bottom number and shows the total equal parts.",
  },
  {
    id: "science-water",
    track: "Science",
    title: "The water cycle",
    minutes: 7,
    body: "The water cycle moves water around Earth. Heat causes evaporation, water vapour cools and condenses into clouds, and precipitation returns water to the surface as rain, snow or hail. Water then collects in rivers, lakes and oceans.",
    question: "What is the process where water vapour cools to form droplets?",
    options: ["Condensation", "Evaporation", "Collection"],
    answer: 0,
    explanation: "Condensation forms tiny liquid water droplets that make clouds.",
  },
  {
    id: "language-reading",
    track: "Language & Literacy",
    title: "Finding the main idea",
    minutes: 6,
    body: "The main idea is the central point a passage communicates. Supporting details explain or give examples of that point. To find it, ask what the whole paragraph is mostly about rather than focusing on one interesting detail.",
    question: "What does the main idea describe?",
    options: ["A minor detail", "The central point", "Only the final word"],
    answer: 1,
    explanation: "The main idea expresses the central point of a passage.",
  },
  {
    id: "finance-saving",
    track: "Life skills",
    title: "Setting a savings goal",
    minutes: 6,
    body: "A savings goal names what you are saving for, how much is needed and when you hope to reach it. Saving a manageable amount regularly and tracking progress can make a goal easier to achieve. Avoid sharing financial or account details online.",
    question: "Which is the clearest savings goal?",
    options: [
      "Save some money someday",
      "Save KSh 500 by the end of next month",
      "Spend whatever is left",
    ],
    answer: 1,
    explanation: "A clear goal includes an amount and a time frame.",
  },
];
type StudyPlan = {
  subject: string;
  goal: string;
  date: string;
  minutes: number;
  createdAt: number;
};
type EduRow = Record<string, string>;
type EduSuite = {
  classes: EduRow[];
  assignments: EduRow[];
  exams: EduRow[];
  records: EduRow[];
  projects: EduRow[];
  docs: EduRow[];
};
const emptyEduSuite: EduSuite = {
  classes: [],
  assignments: [],
  exams: [],
  records: [],
  projects: [],
  docs: [],
};

function EducationCenter() {
  const { userId } = Route.useRouteContext();
  const progressKey = `atfun_education_${userId}`;
  const suiteKey = `atfun_edu_suite_v1_${userId}`;
  const [done, setDone] = useState<string[]>([]);
  const [plans, setPlans] = useState<StudyPlan[]>([]);
  const [suite, setSuite] = useState<EduSuite>(emptyEduSuite);
  const [loaded, setLoaded] = useState(false);
  const [activeLesson, setActiveLesson] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [feedback, setFeedback] = useState<Record<string, string>>({});
  const [plan, setPlan] = useState({ subject: "", goal: "", date: "", minutes: "30" });
  const [fields, setFields] = useState<Record<string, string>>({});
  const [classFields, setClassFields] = useState({ name: "", teacher: "" });
  const [assignmentFields, setAssignmentFields] = useState({
    title: "",
    course: "",
    due: "",
    body: "",
  });
  const [examFields, setExamFields] = useState({ title: "", course: "", questions: "" });
  const [recordFields, setRecordFields] = useState({ name: "", course: "", result: "" });
  const [projectFields, setProjectFields] = useState({ name: "", description: "" });
  const [docFields, setDocFields] = useState({ title: "", body: "" });

  useEffect(() => {
    try {
      const p = JSON.parse(window.localStorage.getItem(progressKey) || "{}");
      const s = JSON.parse(window.localStorage.getItem(suiteKey) || "{}");
      setDone(Array.isArray(p.done) ? p.done : []);
      setPlans(Array.isArray(p.plans) ? p.plans : []);
      setSuite({
        classes: Array.isArray(s.classes) ? s.classes : [],
        assignments: Array.isArray(s.assignments) ? s.assignments : [],
        exams: Array.isArray(s.exams) ? s.exams : [],
        records: Array.isArray(s.records) ? s.records : [],
        projects: Array.isArray(s.projects) ? s.projects : [],
        docs: Array.isArray(s.docs) ? s.docs : [],
      });
    } catch {
      toast.error("Some saved learning records could not be read.");
    } finally {
      setLoaded(true);
    }
  }, [progressKey, suiteKey]);

  function persistProgress(nextDone: string[], nextPlans: StudyPlan[]) {
    try {
      window.localStorage.setItem(
        progressKey,
        JSON.stringify({ done: nextDone, plans: nextPlans }),
      );
      setDone(nextDone);
      setPlans(nextPlans);
      return true;
    } catch {
      toast.error("Could not save learning progress on this device.");
      return false;
    }
  }
  function persistSuite(next: EduSuite) {
    try {
      window.localStorage.setItem(suiteKey, JSON.stringify(next));
      setSuite(next);
      return true;
    } catch {
      toast.error("Could not save workspace data on this device.");
      return false;
    }
  }
  function addPlan() {
    if (!plan.subject.trim() || !plan.goal.trim() || !plan.date) {
      toast.error("Complete the subject, learning goal and study date.");
      return;
    }
    const minutes = Math.min(240, Math.max(10, Number(plan.minutes) || 30));
    if (
      persistProgress(
        done,
        [
          {
            ...plan,
            subject: plan.subject.trim().slice(0, 60),
            goal: plan.goal.trim().slice(0, 120),
            minutes,
            createdAt: Date.now(),
          },
          ...plans,
        ].slice(0, 100),
      )
    ) {
      setPlan({ subject: "", goal: "", date: "", minutes: "30" });
      toast.success("Study plan saved.");
    }
  }
  function checkAnswer(lesson: EducationLesson) {
    if (answers[lesson.id] === undefined) {
      toast.error("Choose an answer first.");
      return;
    }
    if (answers[lesson.id] === lesson.answer) {
      const next = [...new Set([...done, lesson.id])];
      persistProgress(next, plans);
      setFeedback({ ...feedback, [lesson.id]: "Correct. " + lesson.explanation });
    } else setFeedback({ ...feedback, [lesson.id]: "Not quite. " + lesson.explanation });
  }
  function removeRow(section: keyof EduSuite, index: number) {
    persistSuite({ ...suite, [section]: suite[section].filter((_, i) => i !== index) });
  }
  function download(name: string, content: string) {
    try {
      const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Export is unavailable in this browser.");
    }
  }
  function field(
    label: string,
    value: string,
    onChange: (v: string) => void,
    placeholder: string,
    multiline = false,
  ) {
    const cls =
      "w-full rounded-xl border border-border bg-background px-3 py-3 text-sm text-foreground";
    return (
      <label className="block space-y-1 text-sm font-semibold">
        {label}
        {multiline ? (
          <textarea
            className={cls}
            rows={3}
            maxLength={3000}
            placeholder={placeholder}
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
        ) : (
          <input
            className={cls}
            maxLength={120}
            placeholder={placeholder}
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
        )}
      </label>
    );
  }
  if (!loaded) return <section className="p-4">Loading learning centre…</section>;
  const completed = educationLessons.filter((x) => done.includes(x.id)).length;
  const button =
    "min-h-10 rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground";
  const secondary = "min-h-9 rounded-full border border-border px-3 py-1 text-xs font-semibold";
  const section = "space-y-3 rounded-2xl border border-border bg-card p-4";
  const rowCard = "space-y-2 rounded-xl border border-border p-3";
  const list = (sectionName: keyof EduSuite, rows: EduRow[], keys: string[], label: string) =>
    rows.length ? (
      rows.map((item, index) => (
        <article key={index} className={rowCard}>
          <div className="font-bold">{item[keys[0] ?? ""] || label}</div>
          <p className="whitespace-pre-wrap text-sm text-muted-foreground">
            {keys
              .slice(1)
              .map((k) => item[k])
              .filter(Boolean)
              .join(" · ")}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              className={secondary}
              onClick={() =>
                download(
                  `ATFUN-${label.toLowerCase().replaceAll(" ", "-")}-${index + 1}.txt`,
                  JSON.stringify(item, null, 2),
                )
              }
            >
              Export
            </button>
            <button className={secondary} onClick={() => removeRow(sectionName, index)}>
              Delete
            </button>
          </div>
        </article>
      ))
    ) : (
      <p className="text-sm text-muted-foreground">No {label.toLowerCase()} saved yet.</p>
    );

  return (
    <section className="mx-auto w-full max-w-xl space-y-5 p-4">
      <div className="flex items-center gap-2">
        <Link to="/feed" className={secondary}>
          ← Back
        </Link>
        <h1 className="text-xl font-extrabold">ATFUN Learning & University Centre</h1>
      </div>
      <p className="text-sm leading-6 text-muted-foreground">
        Short lessons, knowledge checks and a personal study workspace. Your progress is saved on
        this device for this account.
      </p>
      <div className={section}>
        <div className="flex justify-between gap-2 font-bold">
          <span>Learning progress</span>
          <span>
            {completed}/{educationLessons.length} completed
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary"
            style={{ width: `${(completed / educationLessons.length) * 100}%` }}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Complete a lesson and its quiz to record progress.
        </p>
      </div>
      <div className={section}>
        <h2 className="font-extrabold">Learning paths</h2>
        <p className="text-sm text-muted-foreground">
          Choose a level that matches your current learning. Materials are introductory and should
          be checked against your school curriculum.
        </p>
        <div className="flex flex-wrap gap-2">
          {[
            "Early learning",
            "Primary",
            "Junior secondary",
            "Senior secondary",
            "University & skills",
          ].map((x) => (
            <span key={x} className="rounded-full border border-border px-3 py-1 text-xs">
              {x}
            </span>
          ))}
        </div>
        {[
          "Study skills",
          "Digital skills",
          "Business basics",
          "Technology",
          "Mathematics",
          "Science",
          "Language & Literacy",
          "Life skills",
        ].map((track) => (
          <div key={track} className="flex justify-between border-t border-border pt-2 text-sm">
            <b>{track}</b>
            <span className="text-muted-foreground">
              {educationLessons.filter((x) => x.track === track).length} beginner lesson
            </span>
          </div>
        ))}
      </div>
      <div className={section}>
        <h2 className="font-extrabold">My study planner</h2>
        {field(
          "Subject",
          plan.subject,
          (v) => setPlan({ ...plan, subject: v }),
          "e.g. Mathematics",
        )}
        {field(
          "What will I learn?",
          plan.goal,
          (v) => setPlan({ ...plan, goal: v }),
          "Practise fractions and percentages",
        )}
        <label className="block space-y-1 text-sm font-semibold">
          Study date
          <input
            type="date"
            className="w-full rounded-xl border border-border bg-background px-3 py-3"
            value={plan.date}
            onChange={(e) => setPlan({ ...plan, date: e.target.value })}
          />
        </label>
        <label className="block space-y-1 text-sm font-semibold">
          Minutes
          <input
            type="number"
            min="10"
            max="240"
            className="w-full rounded-xl border border-border bg-background px-3 py-3"
            value={plan.minutes}
            onChange={(e) => setPlan({ ...plan, minutes: e.target.value })}
          />
        </label>
        <button className={button} onClick={addPlan}>
          Save study plan
        </button>
        {plans.map((p, i) => (
          <article key={p.createdAt} className={rowCard}>
            <div className="font-bold">{p.subject}</div>
            <p className="text-sm text-muted-foreground">
              {p.date} · {p.minutes} min · {p.goal}
            </p>
            <button
              className={secondary}
              onClick={() =>
                persistProgress(
                  done,
                  plans.filter((_, j) => j !== i),
                )
              }
            >
              Remove
            </button>
          </article>
        ))}
      </div>
      <div className="space-y-3">
        <h2 className="text-lg font-extrabold">Available lessons</h2>
        {educationLessons.map((lesson, index) => (
          <article key={lesson.id} className={section}>
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full border border-border px-3 py-1 text-xs">
                {lesson.track}
              </span>
              <span className="text-xs font-bold">
                {done.includes(lesson.id) ? "Completed" : lesson.minutes + " min"}
              </span>
            </div>
            <h3 className="font-extrabold">{lesson.title}</h3>
            <p className="text-xs text-muted-foreground">Beginner · Lesson {index + 1}</p>
            <button
              className={secondary}
              onClick={() => setActiveLesson(activeLesson === lesson.id ? null : lesson.id)}
            >
              {activeLesson === lesson.id
                ? "Close lesson"
                : done.includes(lesson.id)
                  ? "Review lesson"
                  : "Start lesson"}
            </button>
            {activeLesson === lesson.id && (
              <div className="space-y-3 border-t border-border pt-3">
                <p className="text-sm leading-6">{lesson.body}</p>
                <p className="font-bold">{lesson.question}</p>
                {lesson.options.map((option, i) => (
                  <label
                    key={option}
                    className="flex items-center gap-2 rounded-xl border border-border p-3 text-sm"
                  >
                    <input
                      type="radio"
                      name={lesson.id}
                      checked={answers[lesson.id] === i}
                      onChange={() => setAnswers({ ...answers, [lesson.id]: i })}
                    />
                    {option}
                  </label>
                ))}
                <button className={button} onClick={() => checkAnswer(lesson)}>
                  Check answer
                </button>
                {feedback[lesson.id] && (
                  <p role="status" className="text-sm font-semibold">
                    {feedback[lesson.id]}
                  </p>
                )}
              </div>
            )}
          </article>
        ))}
      </div>
      <div className={section}>
        <h2 className="font-extrabold">🎓 ATFUN Education & Productivity Suite</h2>
        <p className="text-sm text-muted-foreground">
          Organise classes, assignments, practice assessments, learning records, projects and
          documents. Records are saved on this device for this account.
        </p>
        <div className={rowCard}>
          <h3 className="font-bold">🏫 Online classrooms & courses</h3>
          {field(
            "Class or course name",
            classFields.name,
            (v) => setClassFields({ ...classFields, name: v }),
            "Class or course name",
          )}
          {field(
            "Teacher / facilitator",
            classFields.teacher,
            (v) => setClassFields({ ...classFields, teacher: v }),
            "Teacher / facilitator",
          )}
          <button
            className={button}
            onClick={() => {
              if (!classFields.name.trim()) {
                toast.error("Enter a class name.");
                return;
              }
              persistSuite({
                ...suite,
                classes: [
                  {
                    name: classFields.name.trim(),
                    teacher: classFields.teacher,
                    created: new Date().toISOString(),
                  },
                  ...suite.classes,
                ].slice(0, 100),
              });
              setClassFields({ name: "", teacher: "" });
            }}
          >
            Create class
          </button>
          {list("classes", suite.classes, ["name", "teacher", "created"], "Classes")}
        </div>
        <div className={rowCard}>
          <h3 className="font-bold">📝 Assignments</h3>
          {field(
            "Assignment title",
            assignmentFields.title,
            (v) => setAssignmentFields({ ...assignmentFields, title: v }),
            "Assignment title",
          )}
          {field(
            "Course / class",
            assignmentFields.course,
            (v) => setAssignmentFields({ ...assignmentFields, course: v }),
            "Course / class",
          )}
          <label className="block text-sm font-semibold">
            Due date
            <input
              type="date"
              className="mt-1 w-full rounded-xl border border-border bg-background p-3"
              value={assignmentFields.due}
              onChange={(e) => setAssignmentFields({ ...assignmentFields, due: e.target.value })}
            />
          </label>
          {field(
            "Instructions",
            assignmentFields.body,
            (v) => setAssignmentFields({ ...assignmentFields, body: v }),
            "Assignment instructions",
            true,
          )}
          <button
            className={button}
            onClick={() => {
              if (!assignmentFields.title.trim()) {
                toast.error("Enter an assignment title.");
                return;
              }
              persistSuite({
                ...suite,
                assignments: [
                  { ...assignmentFields, submission: "", created: new Date().toISOString() },
                  ...suite.assignments,
                ].slice(0, 100),
              });
              setAssignmentFields({ title: "", course: "", due: "", body: "" });
            }}
          >
            Save assignment
          </button>
          {list("assignments", suite.assignments, ["title", "course", "due"], "Assignments")}
        </div>
        <div className={rowCard}>
          <h3 className="font-bold">📋 Practice assessments & exams</h3>
          {field(
            "Assessment title",
            examFields.title,
            (v) => setExamFields({ ...examFields, title: v }),
            "Assessment title",
          )}
          {field(
            "Course / class",
            examFields.course,
            (v) => setExamFields({ ...examFields, course: v }),
            "Course / class",
          )}
          {field(
            "Practice questions",
            examFields.questions,
            (v) => setExamFields({ ...examFields, questions: v }),
            "Add practice questions, one per line",
            true,
          )}
          <button
            className={button}
            onClick={() => {
              if (!examFields.title.trim() || !examFields.questions.trim()) {
                toast.error("Enter an assessment title and questions.");
                return;
              }
              persistSuite({
                ...suite,
                exams: [{ ...examFields, created: new Date().toISOString() }, ...suite.exams].slice(
                  0,
                  100,
                ),
              });
              setExamFields({ title: "", course: "", questions: "" });
            }}
          >
            Create practice assessment
          </button>
          {list("exams", suite.exams, ["title", "course", "questions"], "Assessments")}
        </div>
        <div className={rowCard}>
          <h3 className="font-bold">🏅 Learning records & certificate drafts</h3>
          {field(
            "Learner name",
            recordFields.name,
            (v) => setRecordFields({ ...recordFields, name: v }),
            "Learner name",
          )}
          {field(
            "Course / achievement",
            recordFields.course,
            (v) => setRecordFields({ ...recordFields, course: v }),
            "Course / achievement",
          )}
          {field(
            "Result / completion note",
            recordFields.result,
            (v) => setRecordFields({ ...recordFields, result: v }),
            "Result / completion note",
          )}
          <button
            className={button}
            onClick={() => {
              if (
                !recordFields.name.trim() ||
                !recordFields.course.trim() ||
                !recordFields.result.trim()
              ) {
                toast.error("Complete all learning record fields.");
                return;
              }
              persistSuite({
                ...suite,
                records: [
                  { ...recordFields, created: new Date().toISOString() },
                  ...suite.records,
                ].slice(0, 100),
              });
              setRecordFields({ name: "", course: "", result: "" });
            }}
          >
            Save learning record
          </button>
          {suite.records.map((record, i) => (
            <article key={i} className={rowCard}>
              <b>{record["course"]}</b>
              <p className="text-sm">
                {record["name"]} · {record["result"]}
              </p>
              <p className="text-xs text-muted-foreground">
                Personal record · not an accredited qualification
              </p>
              <div className="flex gap-2">
                <button
                  className={secondary}
                  onClick={() =>
                    download(
                      "ATFUN-certificate-draft.txt",
                      `CERTIFICATE DRAFT — NOT AN ACCREDITED QUALIFICATION\nLearner: ${record["name"]}\nAchievement: ${record["course"]}\nResult: ${record["result"]}\nRecorded: ${record["created"]}\n`,
                    )
                  }
                >
                  Export certificate draft
                </button>
                <button className={secondary} onClick={() => removeRow("records", i)}>
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
        <div className={rowCard}>
          <h3 className="font-bold">💼 Office projects & collaboration</h3>
          {field(
            "Project name",
            projectFields.name,
            (v) => setProjectFields({ ...projectFields, name: v }),
            "Project name",
          )}
          {field(
            "Project goals, owners and next steps",
            projectFields.description,
            (v) => setProjectFields({ ...projectFields, description: v }),
            "Project goals and next steps",
            true,
          )}
          <button
            className={button}
            onClick={() => {
              if (!projectFields.name.trim()) {
                toast.error("Enter a project name.");
                return;
              }
              persistSuite({
                ...suite,
                projects: [
                  { ...projectFields, created: new Date().toISOString() },
                  ...suite.projects,
                ].slice(0, 100),
              });
              setProjectFields({ name: "", description: "" });
            }}
          >
            Save project
          </button>
          {list("projects", suite.projects, ["name", "description"], "Projects")}
          <p className="text-xs text-muted-foreground">
            Shared multi-user collaboration requires a connected backend.
          </p>
        </div>
        <div className={rowCard}>
          <h3 className="font-bold">📄 Documents & workspace</h3>
          {field(
            "Document title",
            docFields.title,
            (v) => setDocFields({ ...docFields, title: v }),
            "Document title",
          )}
          {field(
            "Document text",
            docFields.body,
            (v) => setDocFields({ ...docFields, body: v }),
            "Write notes, lesson plans or meeting minutes",
            true,
          )}
          <button
            className={button}
            onClick={() => {
              if (!docFields.title.trim() || !docFields.body.trim()) {
                toast.error("Enter a document title and some text.");
                return;
              }
              persistSuite({
                ...suite,
                docs: [{ ...docFields, updated: new Date().toISOString() }, ...suite.docs].slice(
                  0,
                  100,
                ),
              });
              setDocFields({ title: "", body: "" });
            }}
          >
            Save document
          </button>
          {suite.docs.map((doc, i) => (
            <article key={i} className={rowCard}>
              <b>{doc["title"] ?? "Untitled"}</b>
              <p className="whitespace-pre-wrap text-sm">{doc["body"] ?? ""}</p>
              <div className="flex gap-2">
                <button
                  className={secondary}
                  onClick={() => download("ATFUN-document.txt", doc["body"] ?? "")}
                >
                  Download .txt
                </button>
                <button className={secondary} onClick={() => removeRow("docs", i)}>
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          This workspace stores drafts locally in this browser. It does not provide live virtual
          classrooms, remote teaching, proctored exams, accredited certificates, multi-user
          collaboration or cloud document storage. Do not store sensitive student information here.
        </p>
      </div>
      <p className="text-xs leading-5 text-muted-foreground">
        These are introductory learning materials, not accredited courses, school-approved
        curriculum or official qualifications. Confirm curriculum and university requirements with
        your institution. Teacher-reviewed content, assessments and recognised certificates require
        a formal education programme.
      </p>
    </section>
  );
}

type OfficeDocument = { id: string; title: string; body: string; updatedAt: number };
type OfficeProject = {
  id: string;
  title: string;
  due: string;
  priority: string;
  status: "Planned" | "In progress" | "Completed";
};
type OfficeRecord = { id: string; value: string; createdAt: number };
type OfficeState = {
  documents: OfficeDocument[];
  spreadsheet: string;
  projects: OfficeProject[];
  tableName: string;
  records: OfficeRecord[];
  publication: { title: string; body: string; footer: string };
  presentation: { title: string; slides: string };
};
const emptyOfficeState: OfficeState = {
  documents: [],
  spreadsheet: "Product,Quantity,Price\nBooks,2,150\nPens,5,20",
  projects: [],
  tableName: "My table",
  records: [],
  publication: { title: "My publication", body: "", footer: "" },
  presentation: {
    title: "My presentation",
    slides: "Title slide\nAdd your content here\n---\nSecond slide\nAdd more points",
  },
};
function OfficeCenter() {
  const { userId } = Route.useRouteContext();
  const storageKey = `atfun_office_v1_${userId}`;
  const [state, setState] = useState<OfficeState>(emptyOfficeState);
  const [loaded, setLoaded] = useState(false);
  const [active, setActive] = useState("word");
  const [docTitle, setDocTitle] = useState("My document");
  const [docBody, setDocBody] = useState("");
  const [projectTitle, setProjectTitle] = useState("");
  const [projectDue, setProjectDue] = useState("");
  const [projectPriority, setProjectPriority] = useState("Normal");
  const [recordDraft, setRecordDraft] = useState("");
  const [csvDraft, setCsvDraft] = useState(emptyOfficeState.spreadsheet);
  const [tableDraft, setTableDraft] = useState("My table");
  const [publication, setPublication] = useState(emptyOfficeState.publication);
  const [presentation, setPresentation] = useState(emptyOfficeState.presentation);

  useEffect(() => {
    try {
      const parsed = JSON.parse(
        window.localStorage.getItem(storageKey) || "{}",
      ) as Partial<OfficeState>;
      const next = { ...emptyOfficeState, ...parsed };
      next.documents = Array.isArray(parsed.documents) ? parsed.documents : [];
      next.projects = Array.isArray(parsed.projects) ? parsed.projects : [];
      next.records = Array.isArray(parsed.records) ? parsed.records : [];
      next.publication = { ...emptyOfficeState.publication, ...parsed.publication };
      next.presentation = { ...emptyOfficeState.presentation, ...parsed.presentation };
      setState(next);
      setCsvDraft(next.spreadsheet);
      setTableDraft(next.tableName);
      setPublication(next.publication);
      setPresentation(next.presentation);
    } catch {
      toast.error("Saved Office workspace data could not be read.");
    } finally {
      setLoaded(true);
    }
  }, [storageKey]);

  function persist(next: OfficeState) {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
      setState(next);
      return true;
    } catch {
      toast.error("Could not save Office data. Export important work before continuing.");
      return false;
    }
  }
  function downloadFile(name: string, data: string, type: string) {
    const url = URL.createObjectURL(new Blob([data], { type }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = name;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function saveDocument() {
    const title = docTitle.trim().slice(0, 100) || "Untitled";
    const nextDoc = { id: crypto.randomUUID(), title, body: docBody, updatedAt: Date.now() };
    const next = { ...state, documents: [nextDoc, ...state.documents].slice(0, 100) };
    if (persist(next)) toast.success("Document saved on this device.");
  }
  function openDocument(doc: OfficeDocument) {
    setDocTitle(doc.title);
    setDocBody(doc.body);
    setActive("word");
  }
  function addProject() {
    if (!projectTitle.trim()) {
      toast.error("Enter a project or task name.");
      return;
    }
    const next = {
      ...state,
      projects: [
        {
          id: crypto.randomUUID(),
          title: projectTitle.trim().slice(0, 140),
          due: projectDue,
          priority: projectPriority,
          status: "Planned" as const,
        },
        ...state.projects,
      ].slice(0, 150),
    };
    if (persist(next)) {
      setProjectTitle("");
      setProjectDue("");
      toast.success("Task added to your project plan.");
    }
  }
  function changeProject(id: string) {
    const order = ["Planned", "In progress", "Completed"] as const;
    persist({
      ...state,
      projects: state.projects.map((p) =>
        p.id === id
          ? { ...p, status: order[(order.indexOf(p.status) + 1) % order.length] ?? "Planned" }
          : p,
      ),
    });
  }
  function saveSpreadsheet() {
    if (persist({ ...state, spreadsheet: csvDraft })) toast.success("Spreadsheet saved.");
  }
  function addRecord() {
    if (!recordDraft.trim()) {
      toast.error("Enter at least one record.");
      return;
    }
    const next = {
      ...state,
      tableName: tableDraft.trim().slice(0, 80) || "My table",
      records: [
        {
          id: crypto.randomUUID(),
          value: recordDraft.trim().slice(0, 1000),
          createdAt: Date.now(),
        },
        ...state.records,
      ].slice(0, 500),
    };
    if (persist(next)) setRecordDraft("");
  }
  function savePublication() {
    if (persist({ ...state, publication })) toast.success("Publication saved.");
  }
  function savePresentation() {
    if (persist({ ...state, presentation })) toast.success("Presentation saved.");
  }
  const field = "min-h-11 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm";
  const label = "mb-1 block text-sm font-semibold";
  if (!loaded) return <section className="p-4">Loading ATFUN Office…</section>;
  const tabs: [string, string][] = [
    ["word", "📝 Word"],
    ["excel", "📊 Excel"],
    ["planner", "🗓️ Project Planner"],
    ["access", "🗃️ Access"],
    ["publisher", "📰 Publisher"],
    ["powerpoint", "📽️ PowerPoint"],
  ];
  const csvRows = csvDraft
    .split(/\r?\n/)
    .filter((line) => line.trim())
    .map((line) => line.split(","));
  return (
    <section className="mx-auto w-full max-w-xl space-y-5 p-4">
      <div className="flex items-center gap-2">
        <Link
          to="/feed"
          aria-label="Back to ATFUN"
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-border font-bold"
        >
          ←
        </Link>
        <h1 className="text-xl font-extrabold">ATFUN Office</h1>
      </div>
      <p className="text-sm leading-6 text-muted-foreground">
        Six practical workspaces for documents, spreadsheets, projects, records, publications and
        presentations.
      </p>
      <div className="rounded-xl border border-border border-l-4 border-l-primary bg-card p-4 text-sm leading-5 text-muted-foreground">
        Your work is stored locally on this device for your signed-in account. Export important
        files and keep a backup. These lightweight tools are not full Microsoft Office applications
        and do not sync or collaborate with other accounts.
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {tabs.map(([id, title]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActive(id)}
            aria-pressed={active === id}
            className={`min-h-11 rounded-xl border px-3 py-2 text-sm font-bold ${active === id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}
          >
            {title}
          </button>
        ))}
      </div>
      {active === "word" && (
        <div className="space-y-3">
          <h2 className="text-lg font-extrabold">Word — documents</h2>
          <label className={label} htmlFor="office-doc-title">
            Document title
          </label>
          <input
            id="office-doc-title"
            className={field}
            maxLength={100}
            value={docTitle}
            onChange={(e) => setDocTitle(e.target.value)}
          />
          <label className={label} htmlFor="office-doc-body">
            Document content
          </label>
          <textarea
            id="office-doc-body"
            className={field}
            rows={12}
            placeholder="Start writing…"
            value={docBody}
            onChange={(e) => setDocBody(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={saveDocument}
              className="min-h-11 rounded-xl bg-primary px-4 font-bold text-primary-foreground"
            >
              Save document
            </button>
            <button
              type="button"
              onClick={() =>
                downloadFile(
                  `${(docTitle || "ATFUN-document").replace(/[^a-z0-9_-]+/gi, "_")}.txt`,
                  docBody,
                  "text/plain;charset=utf-8",
                )
              }
              className="min-h-11 rounded-xl border border-border px-4 font-bold"
            >
              Export .txt
            </button>
            <button
              type="button"
              onClick={() => {
                setDocTitle("My document");
                setDocBody("");
              }}
              className="min-h-11 rounded-xl border border-border px-4 font-bold"
            >
              New document
            </button>
          </div>
          <h3 className="font-extrabold">Saved documents ({state.documents.length})</h3>
          {state.documents.map((doc) => (
            <article
              key={doc.id}
              className="flex items-center gap-2 rounded-xl border border-border bg-card p-3"
            >
              <button
                type="button"
                onClick={() => openDocument(doc)}
                className="min-w-0 flex-1 text-left"
              >
                <b className="block truncate">{doc.title}</b>
                <span className="text-xs text-muted-foreground">
                  {new Date(doc.updatedAt).toLocaleString()}
                </span>
              </button>
              <button
                type="button"
                onClick={() =>
                  persist({ ...state, documents: state.documents.filter((d) => d.id !== doc.id) })
                }
                className="rounded-full border border-border px-3 py-2 text-xs font-bold"
              >
                Delete
              </button>
            </article>
          ))}
        </div>
      )}
      {active === "excel" && (
        <div className="space-y-3">
          <h2 className="text-lg font-extrabold">Excel — spreadsheet</h2>
          <p className="text-sm text-muted-foreground">
            Enter comma-separated rows. For values containing commas, surround the value with
            quotation marks before exporting.
          </p>
          <textarea
            className={field}
            rows={9}
            aria-label="Spreadsheet CSV data"
            value={csvDraft}
            onChange={(e) => setCsvDraft(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={saveSpreadsheet}
              className="min-h-11 rounded-xl bg-primary px-4 font-bold text-primary-foreground"
            >
              Save sheet
            </button>
            <button
              type="button"
              onClick={() => downloadFile("ATFUN-sheet.csv", csvDraft, "text/csv;charset=utf-8")}
              className="min-h-11 rounded-xl border border-border px-4 font-bold"
            >
              Export CSV
            </button>
          </div>
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full text-left text-sm">
              <tbody>
                {csvRows.map((row, i) => (
                  <tr key={i} className="border-b border-border">
                    {row.map((cell, j) => (
                      <td key={j} className="min-w-20 p-2">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {active === "planner" && (
        <div className="space-y-3">
          <h2 className="text-lg font-extrabold">Project Planner</h2>
          <label className={label} htmlFor="office-project-title">
            Project or task
          </label>
          <input
            id="office-project-title"
            className={field}
            maxLength={140}
            value={projectTitle}
            onChange={(e) => setProjectTitle(e.target.value)}
            placeholder="e.g. Prepare ATFUN launch plan"
          />
          <label className={label} htmlFor="office-project-due">
            Target date
          </label>
          <input
            id="office-project-due"
            type="date"
            className={field}
            value={projectDue}
            onChange={(e) => setProjectDue(e.target.value)}
          />
          <label className={label} htmlFor="office-project-priority">
            Priority
          </label>
          <select
            id="office-project-priority"
            className={field}
            value={projectPriority}
            onChange={(e) => setProjectPriority(e.target.value)}
          >
            <option>Normal</option>
            <option>High</option>
            <option>Low</option>
          </select>
          <button
            type="button"
            onClick={addProject}
            className="min-h-11 rounded-xl bg-primary px-4 font-bold text-primary-foreground"
          >
            Add to project plan
          </button>
          <h3 className="font-extrabold">My project plan ({state.projects.length})</h3>
          {state.projects.map((project) => (
            <article
              key={project.id}
              className="space-y-2 rounded-xl border border-border bg-card p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <b>{project.title}</b>
                <span className="rounded-full border border-border px-2 py-1 text-xs">
                  {project.status}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {project.priority} priority{project.due ? ` · Due ${project.due}` : ""}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => changeProject(project.id)}
                  className="rounded-full border border-border px-3 py-2 text-xs font-bold"
                >
                  Update status
                </button>
                <button
                  type="button"
                  onClick={() =>
                    persist({
                      ...state,
                      projects: state.projects.filter((p) => p.id !== project.id),
                    })
                  }
                  className="rounded-full border border-border px-3 py-2 text-xs font-bold"
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
          {!state.projects.length && (
            <p className="text-sm text-muted-foreground">No project actions yet.</p>
          )}
        </div>
      )}
      {active === "access" && (
        <div className="space-y-3">
          <h2 className="text-lg font-extrabold">Access — local records table</h2>
          <p className="text-sm text-muted-foreground">
            A simple local record list, not a relational database engine.
          </p>
          <label className={label} htmlFor="office-table-name">
            Table name
          </label>
          <input
            id="office-table-name"
            className={field}
            maxLength={80}
            value={tableDraft}
            onChange={(e) => setTableDraft(e.target.value)}
          />
          <label className={label} htmlFor="office-record">
            New record
          </label>
          <textarea
            id="office-record"
            className={field}
            rows={3}
            value={recordDraft}
            onChange={(e) => setRecordDraft(e.target.value)}
            placeholder="Enter one record…"
          />
          <button
            type="button"
            onClick={addRecord}
            className="min-h-11 rounded-xl bg-primary px-4 font-bold text-primary-foreground"
          >
            Add record
          </button>
          <h3 className="font-extrabold">
            {state.tableName} ({state.records.length})
          </h3>
          {state.records.map((record) => (
            <article
              key={record.id}
              className="flex items-start gap-2 rounded-xl border border-border bg-card p-3"
            >
              <p className="min-w-0 flex-1 whitespace-pre-wrap text-sm">{record.value}</p>
              <button
                type="button"
                onClick={() =>
                  persist({ ...state, records: state.records.filter((r) => r.id !== record.id) })
                }
                className="rounded-full border border-border px-3 py-2 text-xs font-bold"
              >
                Delete
              </button>
            </article>
          ))}
        </div>
      )}
      {active === "publisher" && (
        <div className="space-y-3">
          <h2 className="text-lg font-extrabold">Publisher — flyers and pages</h2>
          <label className={label} htmlFor="office-pub-title">
            Headline
          </label>
          <input
            id="office-pub-title"
            className={field}
            maxLength={120}
            value={publication.title}
            onChange={(e) => setPublication({ ...publication, title: e.target.value })}
          />
          <label className={label} htmlFor="office-pub-body">
            Publication text
          </label>
          <textarea
            id="office-pub-body"
            className={field}
            rows={8}
            value={publication.body}
            onChange={(e) => setPublication({ ...publication, body: e.target.value })}
          />
          <label className={label} htmlFor="office-pub-footer">
            Footer / contact details
          </label>
          <input
            id="office-pub-footer"
            className={field}
            maxLength={180}
            value={publication.footer}
            onChange={(e) => setPublication({ ...publication, footer: e.target.value })}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={savePublication}
              className="min-h-11 rounded-xl bg-primary px-4 font-bold text-primary-foreground"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() =>
                downloadFile(
                  "ATFUN-publication.html",
                  `<!doctype html><meta charset="utf-8"><title>${publication.title.replace(/[&<>"]/g, "")}</title><main style="max-width:800px;margin:40px auto;font:18px Arial"><h1>${publication.title.replace(/[&<>"]/g, "")}</h1><p>${publication.body.replace(/[&<>"]/g, "").replace(/\n/g, "<br>")}</p><footer>${publication.footer.replace(/[&<>"]/g, "")}</footer></main>`,
                  "text/html;charset=utf-8",
                )
              }
              className="min-h-11 rounded-xl border border-border px-4 font-bold"
            >
              Export HTML
            </button>
          </div>
        </div>
      )}
      {active === "powerpoint" && (
        <div className="space-y-3">
          <h2 className="text-lg font-extrabold">PowerPoint — presentations</h2>
          <p className="text-sm text-muted-foreground">
            Put <code>---</code> on a separate line between slides. Export creates a browser-based
            presentation you can open and print.
          </p>
          <label className={label} htmlFor="office-ppt-title">
            Presentation title
          </label>
          <input
            id="office-ppt-title"
            className={field}
            maxLength={120}
            value={presentation.title}
            onChange={(e) => setPresentation({ ...presentation, title: e.target.value })}
          />
          <label className={label} htmlFor="office-ppt-slides">
            Slides
          </label>
          <textarea
            id="office-ppt-slides"
            className={field}
            rows={10}
            value={presentation.slides}
            onChange={(e) => setPresentation({ ...presentation, slides: e.target.value })}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={savePresentation}
              className="min-h-11 rounded-xl bg-primary px-4 font-bold text-primary-foreground"
            >
              Save slides
            </button>
            <button
              type="button"
              onClick={() => {
                const slides = presentation.slides.split(/\n---\n/);
                const safe = (v: string) =>
                  v.replace(
                    /[&<>"]/g,
                    (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch] || ch,
                  );
                const html = `<!doctype html><meta charset="utf-8"><title>${safe(presentation.title)}</title><style>body{margin:0;background:#111;color:#fff;font:22px Arial}.slide{min-height:100vh;padding:10vh;box-sizing:border-box;border-bottom:1px solid #555;page-break-after:always}</style>${slides.map((slide, i) => `<section class="slide"><h1>${safe(presentation.title)}</h1><h2>Slide ${i + 1}</h2><p>${safe(slide).replace(/\n/g, "<br>")}</p></section>`).join("")}`;
                downloadFile("ATFUN-presentation.html", html, "text/html;charset=utf-8");
              }}
              className="min-h-11 rounded-xl border border-border px-4 font-bold"
            >
              Export presentation
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function AdvertisingCenter() {
  const { userId } = Route.useRouteContext();
  const draftsKey = `atfun_ad_drafts_${userId}`;
  const campaignsKey = `atfun_ad_campaigns_${userId}`;
  const [drafts, setDrafts] = useState<PromotionDraft[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignPlan[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState("Product");
  const [description, setDescription] = useState("");
  const [contact, setContact] = useState("");
  const [selectedDraft, setSelectedDraft] = useState("");
  const [budget, setBudget] = useState("");
  const [days, setDays] = useState("7");
  const [objective, setObjective] = useState("Awareness");
  const [audience, setAudience] = useState("Broad adult audience");

  useEffect(() => {
    try {
      const savedDrafts: unknown = JSON.parse(window.localStorage.getItem(draftsKey) || "[]");
      const savedCampaigns: unknown = JSON.parse(window.localStorage.getItem(campaignsKey) || "[]");
      const draftRows = Array.isArray(savedDrafts) ? (savedDrafts as PromotionDraft[]) : [];
      setDrafts(draftRows);
      setSelectedDraft(draftRows[0] ? String(draftRows[0].createdAt) : "");
      setCampaigns(Array.isArray(savedCampaigns) ? (savedCampaigns as CampaignPlan[]) : []);
    } catch {
      toast.error("Saved advertising data could not be read on this device.");
    } finally {
      setLoaded(true);
    }
  }, [draftsKey, campaignsKey]);

  const selectedDraftExists = useMemo(
    () => drafts.some((draft) => String(draft.createdAt) === selectedDraft),
    [drafts, selectedDraft],
  );

  function saveDrafts(next: PromotionDraft[]) {
    try {
      window.localStorage.setItem(draftsKey, JSON.stringify(next.slice(0, 50)));
      setDrafts(next.slice(0, 50));
      return true;
    } catch {
      toast.error("Could not save promotion drafts on this device.");
      return false;
    }
  }

  function saveCampaigns(next: CampaignPlan[]) {
    try {
      window.localStorage.setItem(campaignsKey, JSON.stringify(next.slice(0, 50)));
      setCampaigns(next.slice(0, 50));
      return true;
    } catch {
      toast.error("Could not save campaign plans on this device.");
      return false;
    }
  }

  function createDraft() {
    const cleanTitle = title.trim().slice(0, 70);
    const cleanDescription = description.trim().slice(0, 300);
    if (!cleanTitle || !cleanDescription) {
      toast.error("Add a title and description first.");
      return;
    }
    const draft: PromotionDraft = {
      title: cleanTitle,
      kind,
      desc: cleanDescription,
      contact: contact.trim().slice(0, 120),
      createdAt: Date.now(),
    };
    if (saveDrafts([draft, ...drafts])) {
      setSelectedDraft(String(draft.createdAt));
      setTitle("");
      setKind("Product");
      setDescription("");
      setContact("");
      toast.success("Promotion draft saved on this device.");
    }
  }

  function deleteDraft(index: number) {
    if (saveDrafts(drafts.filter((_, current) => current !== index))) {
      toast.success("Draft deleted.");
    }
  }

  function createCampaign() {
    const draft = drafts.find((entry) => String(entry.createdAt) === selectedDraft);
    const plannedBudget = Number(budget);
    if (!draft) {
      toast.error("Save or select a promotion draft first.");
      return;
    }
    if (!Number.isFinite(plannedBudget) || plannedBudget < 0 || plannedBudget > 100000000) {
      toast.error("Enter a valid planned budget.");
      return;
    }
    const campaign: CampaignPlan = {
      title: draft.title,
      kind: draft.kind,
      draftCreatedAt: draft.createdAt,
      budget: plannedBudget,
      days: Number(days),
      objective,
      audience,
      status: "Planned",
      createdAt: Date.now(),
    };
    if (saveCampaigns([campaign, ...campaigns])) {
      setBudget("");
      toast.success("Campaign plan saved on this device.");
    }
  }

  function toggleCampaign(index: number) {
    saveCampaigns(
      campaigns.map((campaign, current) =>
        current === index
          ? { ...campaign, status: campaign.status === "Paused" ? "Planned" : "Paused" }
          : campaign,
      ),
    );
  }

  function deleteCampaign(index: number) {
    if (saveCampaigns(campaigns.filter((_, current) => current !== index))) {
      toast.success("Campaign plan deleted.");
    }
  }

  const fieldClass =
    "mt-1 w-full rounded-xl border border-border bg-background px-3 py-3 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary";
  const labelClass = "block text-sm font-semibold text-foreground";

  if (!loaded) {
    return (
      <section className="mx-auto w-full max-w-xl p-4">Loading advertising workspace…</section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-xl space-y-5 p-4">
      <div className="flex items-center gap-2">
        <Link
          to="/feed"
          aria-label="Back to ATFUN"
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-border font-bold"
        >
          ←
        </Link>
        <h1 className="text-xl font-extrabold">ATFUN Advertising Center</h1>
      </div>
      <p className="text-sm leading-6 text-muted-foreground">
        Create promotional drafts and organise campaign budgets, durations and objectives before
        launch.
      </p>

      <div className="rounded-xl border border-border border-l-4 border-l-primary bg-card p-4">
        <p className="font-bold">Ad preview workspace</p>
        <p className="mt-1 text-sm leading-5 text-muted-foreground">
          Drafts are saved only on this device. No advert is published, no payment is taken and no
          audience targeting is active.
        </p>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-extrabold">Create a promotion</h2>
        <label className={labelClass} htmlFor="ad-title">
          Promotion title
        </label>
        <input
          id="ad-title"
          className={fieldClass}
          maxLength={70}
          placeholder="e.g. Weekend art showcase"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
        <label className={labelClass} htmlFor="ad-kind">
          Promotion type
        </label>
        <select
          id="ad-kind"
          className={fieldClass}
          value={kind}
          onChange={(event) => setKind(event.target.value)}
        >
          {["Product", "Service", "Event", "Creative project", "Community announcement"].map(
            (option) => (
              <option key={option}>{option}</option>
            ),
          )}
        </select>
        <label className={labelClass} htmlFor="ad-desc">
          Short description
        </label>
        <textarea
          id="ad-desc"
          className={fieldClass}
          rows={4}
          maxLength={300}
          placeholder="Describe what people should know…"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
        <label className={labelClass} htmlFor="ad-contact">
          Public contact or link (optional)
        </label>
        <input
          id="ad-contact"
          className={fieldClass}
          maxLength={120}
          placeholder="A public website or business page"
          value={contact}
          onChange={(event) => setContact(event.target.value)}
        />
        <button
          type="button"
          onClick={createDraft}
          className="min-h-11 w-full rounded-xl bg-primary px-4 py-3 text-sm font-extrabold text-primary-foreground"
        >
          Save promotion draft
        </button>
      </div>

      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        <h2 className="text-lg font-extrabold">Campaign planner</h2>
        <p className="text-sm leading-5 text-muted-foreground">
          Turn a promotion draft into a campaign plan. Budgets and schedules are planning estimates
          only; this does not buy ads or publish a campaign.
        </p>
        <label className={labelClass} htmlFor="ad-campaign-draft">
          Promotion draft
        </label>
        <select
          id="ad-campaign-draft"
          className={fieldClass}
          value={selectedDraft}
          onChange={(event) => setSelectedDraft(event.target.value)}
        >
          {drafts.length ? (
            drafts.map((draft) => (
              <option key={draft.createdAt} value={String(draft.createdAt)}>
                {draft.title || "Untitled promotion"}
              </option>
            ))
          ) : (
            <option value="">Save a promotion draft first</option>
          )}
        </select>
        <label className={labelClass} htmlFor="ad-budget">
          Planned budget (KSh)
        </label>
        <input
          id="ad-budget"
          className={fieldClass}
          type="number"
          min="0"
          max="100000000"
          step="50"
          inputMode="numeric"
          placeholder="e.g. 1500"
          value={budget}
          onChange={(event) => setBudget(event.target.value)}
        />
        <label className={labelClass} htmlFor="ad-duration">
          Campaign duration
        </label>
        <select
          id="ad-duration"
          className={fieldClass}
          value={days}
          onChange={(event) => setDays(event.target.value)}
        >
          {[
            ["1", "1 day"],
            ["3", "3 days"],
            ["7", "7 days"],
            ["14", "14 days"],
            ["30", "30 days"],
          ].map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <label className={labelClass} htmlFor="ad-objective">
          Campaign objective
        </label>
        <select
          id="ad-objective"
          className={fieldClass}
          value={objective}
          onChange={(event) => setObjective(event.target.value)}
        >
          {[
            "Awareness",
            "Website visits",
            "Messages and enquiries",
            "Event attendance",
            "Product discovery",
          ].map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
        <label className={labelClass} htmlFor="ad-audience">
          Audience approach
        </label>
        <select
          id="ad-audience"
          className={fieldClass}
          value={audience}
          onChange={(event) => setAudience(event.target.value)}
        >
          {[
            "Broad adult audience",
            "People interested in this category",
            "Nearby adults (requires location services)",
          ].map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={createCampaign}
          disabled={!selectedDraftExists}
          className="min-h-11 w-full rounded-xl bg-primary px-4 py-3 text-sm font-extrabold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
        >
          Save campaign plan
        </button>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-extrabold">Campaign plans ({campaigns.length})</h2>
        {campaigns.length ? (
          campaigns.map((campaign, index) => (
            <article
              key={campaign.createdAt}
              className="space-y-2 rounded-xl border border-border bg-card p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold">{campaign.title || "Campaign"}</h3>
                <span className="rounded-full border border-border px-3 py-1 text-xs font-bold">
                  {campaign.status || "Planned"}
                </span>
              </div>
              <p className="text-sm text-muted-foreground">
                KSh {Number(campaign.budget || 0).toLocaleString()} · {Number(campaign.days || 7)}{" "}
                days · {campaign.objective || "Awareness"}
              </p>
              <p className="text-xs text-muted-foreground">
                Audience: {campaign.audience || "Broad adult audience"} ·{" "}
                {new Date(campaign.createdAt || Date.now()).toLocaleDateString()}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => toggleCampaign(index)}
                  className="min-h-9 rounded-full border border-border px-3 text-xs font-bold"
                >
                  {campaign.status === "Paused" ? "Resume plan" : "Pause plan"}
                </button>
                <button
                  type="button"
                  onClick={() => deleteCampaign(index)}
                  className="min-h-9 rounded-full border border-border px-3 text-xs font-bold"
                >
                  Delete
                </button>
              </div>
            </article>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">
            No campaign plans yet. Save a promotion draft, then plan its budget and duration.
          </p>
        )}
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-extrabold">Your saved drafts ({drafts.length})</h2>
        {drafts.length ? (
          drafts.map((draft, index) => (
            <article
              key={draft.createdAt}
              className="space-y-2 rounded-xl border border-border bg-card p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold">{draft.title || "Untitled promotion"}</h3>
                <span className="rounded-full border border-border px-3 py-1 text-xs font-bold">
                  {draft.kind || "Promotion"}
                </span>
              </div>
              <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                {draft.desc || ""}
              </p>
              {draft.contact && (
                <p className="break-all text-xs text-muted-foreground">{draft.contact}</p>
              )}
              <button
                type="button"
                onClick={() => deleteDraft(index)}
                className="min-h-9 rounded-full border border-border px-3 text-xs font-bold"
              >
                Delete draft
              </button>
            </article>
          ))
        ) : (
          <p className="text-sm text-muted-foreground">You have no saved promotion drafts yet.</p>
        )}
      </div>

      <div className="rounded-xl border border-border bg-card p-4">
        <h2 className="font-extrabold">Advertising safety</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-5 text-muted-foreground">
          <li>Be truthful about products, prices and claims.</li>
          <li>
            Do not include passwords, private phone numbers, home addresses or personal documents.
          </li>
          <li>Do not advertise restricted or unsafe products.</li>
          <li>Get permission before using another person&apos;s photos, logo or work.</li>
          <li>Do not target children with manipulative or inappropriate promotions.</li>
        </ul>
      </div>
    </section>
  );
}

function OfflineCenter() {
  const [online, setOnline] = useState(typeof navigator === "undefined" ? true : navigator.onLine);
  const [checkedAt, setCheckedAt] = useState(Date.now());

  useEffect(() => {
    const update = () => {
      setOnline(navigator.onLine);
      setCheckedAt(Date.now());
    };
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  async function checkConnection() {
    setOnline(navigator.onLine);
    setCheckedAt(Date.now());
    toast(
      navigator.onLine
        ? "Your device reports that it is online."
        : "Your device reports that it is offline.",
    );
  }

  const statusClass = online
    ? "border-emerald-300 bg-emerald-50 text-emerald-900"
    : "border-amber-300 bg-amber-50 text-amber-950";

  return (
    <section className="mx-auto w-full max-w-2xl space-y-4 p-4">
      <div className="rounded-2xl bg-gradient-to-br from-slate-950 via-slate-800 to-blue-900 p-5 text-white shadow-lg">
        <div className="flex items-center gap-3">
          <Link
            to="/feed"
            aria-label="Back to ATFUN"
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-white/40 font-bold"
          >
            ←
          </Link>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-200">ATFUN tools</p>
            <h1 className="text-xl font-black">Offline Center</h1>
          </div>
        </div>
        <p className="mt-3 text-sm leading-6 text-blue-50">
          Check your connection and learn what to prepare before using ATFUN with limited or no
          internet.
        </p>
      </div>

      <article className={`rounded-xl border p-4 ${statusClass}`} aria-live="polite">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider">Device connection</p>
            <h2 className="mt-1 text-lg font-extrabold">
              {online ? "You appear to be online" : "You appear to be offline"}
            </h2>
            <p className="mt-1 text-xs">Last checked: {new Date(checkedAt).toLocaleTimeString()}</p>
          </div>
          <span className="text-3xl" aria-hidden="true">
            {online ? "🌐" : "📴"}
          </span>
        </div>
        <button
          type="button"
          onClick={checkConnection}
          className="mt-3 min-h-10 rounded-lg border border-current px-4 py-2 text-sm font-bold"
        >
          Check connection
        </button>
        <p className="mt-2 text-xs leading-5">
          This is the connection status reported by your device. It does not guarantee that ATFUN's
          servers or every service are reachable.
        </p>
      </article>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <article className="rounded-xl border border-border bg-card p-4">
          <h2 className="font-extrabold">Before going offline</h2>
          <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-5 text-muted-foreground">
            <li>Open pages and resources you expect to need while connected.</li>
            <li>Keep important information saved in the relevant feature.</li>
            <li>Finish uploads and wait for their success confirmation.</li>
            <li>Keep your device charged and allow enough storage space.</li>
          </ul>
        </article>
        <article className="rounded-xl border border-border bg-card p-4">
          <h2 className="font-extrabold">When connection returns</h2>
          <ul className="mt-2 list-disc space-y-2 pl-5 text-sm leading-5 text-muted-foreground">
            <li>Reopen ATFUN and refresh the page.</li>
            <li>Check whether pending uploads or actions completed.</li>
            <li>Retry anything that did not receive a success message.</li>
            <li>Avoid submitting the same payment or order twice.</li>
          </ul>
        </article>
      </div>

      <article className="space-y-2 rounded-xl border border-border bg-card p-4">
        <h2 className="font-extrabold">What works offline?</h2>
        <p className="text-sm leading-6 text-muted-foreground">
          Offline availability depends on the feature and what your device has already cached or
          saved. Some drafts and preferences may remain on this device, but feeds, messages, live
          broadcasts, account updates, uploads, payments and other server-based actions need a
          connection.
        </p>
        <div className="rounded-lg bg-muted/50 p-3 text-sm leading-5">
          <b>Important:</b> Do not assume a post, message, order, payment or upload has been sent
          until ATFUN confirms it.
        </div>
      </article>

      <article className="rounded-xl border border-border bg-card p-4">
        <h2 className="font-extrabold">Protect your saved data</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Clearing browser or app data, uninstalling the app, or changing devices may remove
          information stored only on this device. Keep separate backups of important work.
        </p>
      </article>
    </section>
  );
}
