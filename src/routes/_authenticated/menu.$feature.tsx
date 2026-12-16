import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  Search,
  Upload,
  X,
  FileText,
  Pencil,
  Trash2,
  Bookmark,
  EllipsisVertical,
  RefreshCw,
  Heart,
  MessageCircle,
  Share2,
  Download,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { MusicUploadStudio } from "@/components/MusicUploadStudio";
import atfunLogo from "@/assets/atfun-logo.svg";
import { supabase } from "@/integrations/supabase/client";
import { filterRecentNewsItems, getPublicNews } from "@/lib/news.functions";

export const Route = createFileRoute("/_authenticated/menu/$feature")({
  beforeLoad: ({ params }) => {
    if (params.feature === "founder") {
      throw redirect({ to: "/founder-command-center" });
    }
  },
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
  support: {
    title: "CUSTOMER SUPPORT & HELP CENTER",
    description: "Help, support guidance and customer service requests.",
  },
  founder: {
    title: "FOUNDER COMMAND CENTER",
    description: "Restricted founder administration and platform operations.",
    destination: "/founder-command-center",
    action: "Open Founder Command Center",
  },
  language: {
    title: "LANGUAGE & TRANSLATION",
    description: "Language tools and translation services.",
  },
  radio: { title: "LIVE RADIO", description: "Live radio stations and audio broadcasts." },
  tv: { title: "LIVE TV", description: "Television channels and live broadcasts." },
  music: { title: "MUSIC", description: "Music discovery and listening tools." },
  news: { title: "NEWS ALERTS", description: "News headlines and alerts." },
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
  buyerId: string;
  sellerId: string;
  createdAt: number;
  total: number;
  currency: string;
  status: string;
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
  const [saving, setSaving] = useState(false);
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
    let active = true;
    async function loadMarketplace() {
      let localCart: Record<string, number> = {};
      try {
        const parsed = JSON.parse(
          window.localStorage.getItem(storageKey) || "{}",
        ) as Partial<ShopState>;
        localCart = parsed.cart && typeof parsed.cart === "object" ? parsed.cart : {};
      } catch {
        toast.error("Your saved basket could not be read.");
      }

      const [sellerResult, productResult, savedResult, orderResult] = await Promise.all([
        supabase
          .from("marketplace_sellers")
          .select("shop_name,contact,country")
          .eq("user_id", userId)
          .maybeSingle(),
        supabase
          .from("marketplace_products")
          .select(
            "id,seller_id,seller_name,name,category,description,price_value,currency,image_url,status",
          )
          .order("created_at", { ascending: false }),
        supabase.from("marketplace_saved_products").select("product_id").eq("user_id", userId),
        supabase
          .from("marketplace_orders")
          .select(
            "id,buyer_id,seller_id,subtotal,currency,status,created_at,marketplace_order_items(product_name,quantity,unit_price,currency)",
          )
          .or("buyer_id.eq." + userId + ",seller_id.eq." + userId)
          .order("created_at", { ascending: false })
          .limit(50),
      ]);
      if (!active) return;
      if (sellerResult.error) toast.error("Your seller profile could not be loaded.");
      if (productResult.error) toast.error("Marketplace listings could not be loaded.");
      if (savedResult.error) toast.error("Saved products could not be loaded.");
      if (orderResult.error) toast.error("Your orders could not be loaded.");

      const seller = sellerResult.data
        ? {
            name: sellerResult.data.shop_name,
            contact: sellerResult.data.contact,
            country: sellerResult.data.country,
          }
        : emptyShopState.seller;
      const products: ShopProduct[] = (productResult.data ?? []).map((row) => ({
        id: row.id,
        name: row.name,
        category: row.category,
        desc: row.description,
        priceValue: Number(row.price_value),
        currency: row.currency,
        emoji: "📦",
        ...(row.image_url ? { image: row.image_url } : {}),
        sellerId: row.seller_id,
        sellerName: row.seller_name,
        status: row.status as "active" | "deleted",
      }));
      const orders: ShopOrder[] = (orderResult.data ?? []).map((row) => ({
        id: row.id,
        buyerId: row.buyer_id,
        sellerId: row.seller_id,
        createdAt: Date.parse(row.created_at),
        total: Number(row.subtotal),
        currency: row.currency,
        status: row.status,
        items: (row.marketplace_order_items ?? []).map((item) => ({
          name: item.product_name,
          quantity: item.quantity,
          priceValue: Number(item.unit_price),
          currency: item.currency,
        })),
        note:
          row.buyer_id === userId
            ? "Your order is recorded in ATFUN. Payment and delivery are not connected yet."
            : "A buyer placed this order with your shop. Payment and delivery are not connected yet.",
      }));
      const next: ShopState = {
        saved: (savedResult.data ?? []).map((row) => row.product_id),
        cart: localCart,
        products,
        orders,
        seller,
      };
      setState(next);
      setSellerName(seller.name);
      setSellerContact(seller.contact);
      setSellerCountry(seller.country);
      setLoaded(true);
    }
    void loadMarketplace().catch((error) => {
      if (active) {
        setLoaded(true);
        toast.error(error instanceof Error ? error.message : "Marketplace could not be loaded.");
      }
    });
    return () => {
      active = false;
    };
  }, [storageKey, userId]);

  function persist(next: ShopState) {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify({ cart: next.cart }));
      setState(next);
      return true;
    } catch {
      toast.error("Could not save your basket on this device.");
      return false;
    }
  }

  async function refreshProducts() {
    const { data, error } = await supabase
      .from("marketplace_products")
      .select(
        "id,seller_id,seller_name,name,category,description,price_value,currency,image_url,status",
      )
      .order("created_at", { ascending: false });
    if (error) throw error;
    const products: ShopProduct[] = (data ?? []).map((row) => ({
      id: row.id,
      name: row.name,
      category: row.category,
      desc: row.description,
      priceValue: Number(row.price_value),
      currency: row.currency,
      emoji: "📦",
      ...(row.image_url ? { image: row.image_url } : {}),
      sellerId: row.seller_id,
      sellerName: row.seller_name,
      status: row.status as "active" | "deleted",
    }));
    setState((current) => ({ ...current, products }));
  }

  async function refreshOrders() {
    const { data, error } = await supabase
      .from("marketplace_orders")
      .select(
        "id,buyer_id,seller_id,subtotal,currency,status,created_at,marketplace_order_items(product_name,quantity,unit_price,currency)",
      )
      .or("buyer_id.eq." + userId + ",seller_id.eq." + userId)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw error;
    const orders: ShopOrder[] = (data ?? []).map((row) => ({
      id: row.id,
      buyerId: row.buyer_id,
      sellerId: row.seller_id,
      createdAt: Date.parse(row.created_at),
      total: Number(row.subtotal),
      currency: row.currency,
      status: row.status,
      items: (row.marketplace_order_items ?? []).map((item) => ({
        name: item.product_name,
        quantity: item.quantity,
        priceValue: Number(item.unit_price),
        currency: item.currency,
      })),
      note:
        row.buyer_id === userId
          ? "Your order is recorded in ATFUN. Payment and delivery are not connected yet."
          : "A buyer placed this order with your shop. Payment and delivery are not connected yet.",
    }));
    setState((current) => ({ ...current, orders }));
  }

  async function updateOrderStatus(orderId: string, status: "accepted" | "fulfilled") {
    setSaving(true);
    const { error } = await supabase
      .from("marketplace_orders")
      .update({ status })
      .eq("id", orderId)
      .eq("seller_id", userId);
    setSaving(false);
    if (error) {
      toast.error(error.message || "Order status could not be updated.");
      return;
    }
    try {
      await refreshOrders();
      toast.success(status === "accepted" ? "Order accepted." : "Order marked as fulfilled.");
    } catch {
      toast.success("Order status saved.");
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
  async function saveProduct(id: string) {
    if (id.length < 30) return;
    const alreadySaved = state.saved.includes(id);
    const result = alreadySaved
      ? await supabase
          .from("marketplace_saved_products")
          .delete()
          .eq("user_id", userId)
          .eq("product_id", id)
      : await supabase
          .from("marketplace_saved_products")
          .insert({ user_id: userId, product_id: id });
    if (result.error) {
      toast.error(result.error.message || "Could not update saved products.");
      return;
    }
    setState((current) => ({
      ...current,
      saved: alreadySaved ? current.saved.filter((item) => item !== id) : [...current.saved, id],
    }));
  }
  async function saveSeller() {
    const seller = {
      name: sellerName.trim().slice(0, 70),
      contact: sellerContact.trim().slice(0, 100),
      country: sellerCountry.trim().slice(0, 60),
    };
    if (!seller.name || !seller.contact || !seller.country) {
      toast.error("Enter your shop name, seller contact and country.");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("marketplace_sellers").upsert(
      {
        user_id: userId,
        shop_name: seller.name,
        contact: seller.contact,
        country: seller.country,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );
    setSaving(false);
    if (error) {
      toast.error(error.message || "Seller profile could not be saved.");
      return;
    }
    setState((current) => ({ ...current, seller }));
    toast.success("Seller profile saved to ATFUN.");
  }
  async function saveProductListing() {
    const amount = Number(price);
    if (!name.trim()) return toast.error("Enter a product name.");
    if (!Number.isFinite(amount) || amount <= 0 || amount > 999999999)
      return toast.error("Enter a valid product price.");
    const image = imageUrl.trim();
    if (image) {
      try {
        if (new URL(image).protocol !== "https:")
          return toast.error("Product image links must use HTTPS.");
      } catch {
        return toast.error("Enter a valid HTTPS image URL.");
      }
    }
    if (!state.seller.name)
      return toast.error("Save your seller profile before publishing products.");
    const existing = editingId ? state.products.find((p) => p.id === editingId) : undefined;
    const payload = {
      seller_id: userId,
      seller_name: state.seller.name,
      name: name.trim().slice(0, 90),
      category: productCategory,
      description: desc.trim().slice(0, 1200),
      price_value: amount,
      currency,
      image_url: image || null,
      status: "active" as const,
      updated_at: new Date().toISOString(),
    };
    setSaving(true);
    const result = existing
      ? await supabase
          .from("marketplace_products")
          .update(payload)
          .eq("id", existing.id)
          .eq("seller_id", userId)
          .select("id")
          .single()
      : await supabase.from("marketplace_products").insert(payload).select("id").single();
    setSaving(false);
    if (result.error) {
      toast.error(result.error.message || "Product could not be published.");
      return;
    }
    try {
      await refreshProducts();
      setName("");
      setDesc("");
      setPrice("");
      setImageUrl("");
      setEditingId(null);
      toast.success(
        existing ? "Product updated on ATFUN." : "Product published to the ATFUN marketplace.",
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Product saved but the catalogue could not refresh.",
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
  async function checkout() {
    if (!cartRows.length) return toast.error("Your basket is empty.");
    if (!deliveryAddress.trim() || !deliveryPhone.trim())
      return toast.error("Enter a delivery address and contact phone.");
    const currencies = [...new Set(cartRows.map((item) => item.product.currency))];
    if (currencies.length !== 1) return toast.error("Place separate orders for each currency.");
    const sellers = [...new Set(cartRows.map((item) => item.product.sellerId))];
    if (sellers.length !== 1 || sellers[0] === String(userId))
      return toast.error("Place one order at a time, and do not order from your own shop.");
    if (cartRows.some((item) => item.product.demo))
      return toast.error("Remove sample items before placing your order.");
    const orderCurrency = currencies[0];
    if (!orderCurrency) return toast.error("Choose a currency before placing this order.");
    setSaving(true);
    const { error } = await supabase.rpc("place_marketplace_order", {
      p_seller_id: sellers[0],
      p_currency: orderCurrency,
      p_delivery_address: deliveryAddress.trim(),
      p_delivery_phone: deliveryPhone.trim(),
      p_items: cartRows.map((item) => ({ product_id: item.product.id, quantity: item.quantity })),
    });
    setSaving(false);
    if (error) {
      toast.error(error.message || "Your order could not be placed.");
      return;
    }
    const next = { ...state, cart: {} };
    persist(next);
    setDeliveryAddress("");
    setDeliveryPhone("");
    setTab("orders");
    try {
      await refreshOrders();
      toast.success(
        "Your order has been saved to ATFUN. Payment and delivery are not yet connected.",
      );
    } catch {
      toast.success("Your order was saved. Refresh the orders page to see the latest status.");
    }
  }
  const field = "w-full rounded-none border border-border bg-background px-3 py-3 text-sm";
  if (!loaded) return <section className="p-4">Loading ATFUN Shopping…</section>;
  return (
    <section className="min-h-[100dvh] w-full bg-background pb-[calc(64px+env(safe-area-inset-bottom))]">
      <header className="fixed inset-x-0 top-0 z-[100] flex h-12 items-center gap-3 bg-blue-700 px-3 pt-[env(safe-area-inset-top)] text-white shadow-sm">
        <Link
          to="/feed"
          aria-label="Back"
          className="flex size-9 shrink-0 items-center justify-center"
        >
          <ArrowLeft className="size-6" strokeWidth={3} />
        </Link>
        <h1 className="text-lg font-black tracking-wide">SHOPPING</h1>
      </header>
      <div className="fixed inset-x-0 top-[calc(3rem+env(safe-area-inset-top))] z-[90] border-b border-blue-100 bg-background px-3 py-2">
        <div className="relative mx-auto max-w-5xl">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
          <input
            className="h-11 w-full border border-border bg-card pl-10 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            aria-label="Search products"
            placeholder="Search products, shops or categories"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>
      <div className="h-[calc(7rem+env(safe-area-inset-top))]" />
      <div className="mx-auto flex max-w-5xl items-center gap-2 border-b border-border px-2 py-2">
        <p className="min-w-0 flex-1 text-xs font-bold text-muted-foreground">Shop products</p>
        <button
          type="button"
          onClick={() => setTab("sell")}
          className="px-2 py-2 text-xs font-extrabold text-blue-700"
        >
          SELL
        </button>
        <button
          type="button"
          onClick={() => setTab("cart")}
          className="px-2 py-2 text-xs font-extrabold text-blue-700"
        >
          BASKET ({Object.values(state.cart).reduce((a, b) => a + Number(b), 0)})
        </button>
        <button
          type="button"
          onClick={() => setTab("orders")}
          className="px-2 py-2 text-xs font-extrabold text-blue-700"
        >
          ORDERS
        </button>
      </div>
      <nav className="hidden" aria-label="Shopping sections">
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
          <h2 className="text-lg font-extrabold">Discover products ({filtered.length})</h2>
          <div className="grid grid-cols-2 gap-0">
            {filtered.map((p) => (
              <article
                key={p.id}
                className="flex min-w-0 flex-col overflow-hidden border border-border bg-card"
              >
                <div className="flex aspect-square w-full items-center justify-center overflow-hidden bg-sky-50 text-4xl">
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
                <div className="flex flex-1 flex-col gap-1.5 p-2">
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
                      disabled={!!p.demo}
                      className="min-h-9 border border-blue-700 bg-blue-700 px-1 text-[11px] font-bold text-white disabled:opacity-50"
                    >
                      {p.demo ? "Sample only" : "Add to basket"}
                    </button>
                    <button
                      type="button"
                      onClick={() => void saveProduct(p.id)}
                      disabled={!!p.demo}
                      className="min-h-9 border border-border px-1 text-[11px] font-bold disabled:opacity-50"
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
              onClick={() => void saveSeller()}
              disabled={saving}
              className="min-h-11 rounded-xl bg-primary px-4 font-bold text-primary-foreground disabled:opacity-50"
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
                onClick={() => void saveProductListing()}
                disabled={saving}
                className="min-h-11 rounded-xl bg-primary px-4 font-bold text-primary-foreground disabled:opacity-50"
              >
                {saving ? "Saving…" : editingId ? "Save changes" : "Publish product"}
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
                    onClick={async () => {
                      const { error } = await supabase
                        .from("marketplace_products")
                        .update({ status: "deleted" })
                        .eq("id", p.id)
                        .eq("seller_id", userId);
                      if (error) toast.error(error.message || "Product could not be removed.");
                      else {
                        setState((current) => ({
                          ...current,
                          products: current.products.map((item) =>
                            item.id === p.id ? { ...item, status: "deleted" } : item,
                          ),
                        }));
                        toast.success("Product removed from the marketplace.");
                      }
                    }}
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
                onClick={() => void checkout()}
                disabled={saving}
                className="min-h-12 w-full rounded-xl bg-primary px-4 font-extrabold text-primary-foreground disabled:opacity-50"
              >
                {saving ? "Placing order…" : "Place order"}
              </button>
              <button
                type="button"
                onClick={() => persist({ ...state, cart: {} })}
                className="min-h-11 w-full rounded-xl border border-border px-4 font-bold"
              >
                Clear basket
              </button>
              <p className="text-xs text-muted-foreground">
                Orders are stored in ATFUN and visible to the buyer and seller. No payment is
                collected and no delivery is arranged by ATFUN yet.
              </p>
            </div>
          )}
        </div>
      )}
      {tab === "orders" && (
        <div className="space-y-3">
          <h2 className="text-lg font-extrabold">My orders & sales</h2>
          {state.orders.length ? (
            state.orders.map((o) => (
              <article key={o.id} className="space-y-2 rounded-xl border border-border bg-card p-4">
                <div className="flex justify-between gap-2">
                  <b>Order {o.id}</b>
                  <span className="text-xs font-bold text-muted-foreground">
                    {o.status.toUpperCase()}
                  </span>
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
                <p className="text-xs text-muted-foreground">
                  {o.buyerId === String(userId) ? "Purchase" : "Sale"} · {o.note}
                </p>
                {o.sellerId === String(userId) && o.status === "placed" && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void updateOrderStatus(o.id, "accepted")}
                    className="min-h-10 rounded-lg bg-blue-700 px-3 text-sm font-bold text-white disabled:opacity-50"
                  >
                    Accept order
                  </button>
                )}
                {o.sellerId === String(userId) && o.status === "accepted" && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void updateOrderStatus(o.id, "fulfilled")}
                    className="min-h-10 rounded-lg bg-green-700 px-3 text-sm font-bold text-white disabled:opacity-50"
                  >
                    Mark fulfilled
                  </button>
                )}
              </article>
            ))
          ) : (
            <p className="text-sm text-muted-foreground">
              No orders or sales yet. Orders placed with your shop will appear here.
            </p>
          )}
        </div>
      )}
      <div className="mx-2 mt-4 border border-border bg-card p-4">
        <h3 className="font-extrabold">Buyer and seller safety</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          <li>Check product details and seller identity before buying.</li>
          <li>Never share passwords or one-time verification codes.</li>
          <li>Do not send money outside a verified checkout.</li>
          <li>Keep order records and report suspicious listings.</li>
        </ul>
      </div>
      <nav
        aria-label="Shopping categories"
        className="fixed inset-x-0 bottom-0 z-[100] flex min-h-[calc(56px+env(safe-area-inset-bottom))] items-stretch overflow-x-auto border-t-2 border-blue-800 bg-blue-700 pb-[env(safe-area-inset-bottom)] text-white"
      >
        {shopCategories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              setCategory(cat);
              setTab("browse");
            }}
            aria-pressed={category === cat}
            className={`min-w-max shrink-0 px-4 text-xs font-extrabold ${category === cat ? "bg-white text-blue-800 underline underline-offset-4" : "text-white"}`}
          >
            {cat.toUpperCase()}
          </button>
        ))}
      </nav>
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
type LiveNewsItem = {
  id: string;
  title: string;
  url: string;
  image: string;
  source: string;
  publishedAt: string;
  summary?: string;
  category?: string;
  verifiedSource?: boolean;
  videoUrl?: string;
};

const newsPublisherLogoDomains: Record<string, string> = {
  "BBC News": "bbc.com",
  "BBC News Africa": "bbc.com",
  "BBC News Asia": "bbc.com",
  "BBC News Europe": "bbc.com",
  "BBC News US & Canada": "bbc.com",
  "BBC Sport": "bbc.com",
  "BBC Business": "bbc.com",
  "Al Jazeera": "aljazeera.com",
  "The Guardian": "theguardian.com",
  "The EastAfrican": "theeastafrican.co.ke",
  "Nation Africa": "nation.africa",
  "The Standard": "standardmedia.co.ke",
  "Kenya News Agency": "kenyanews.go.ke",
  KBC: "kbc.co.ke",
  "Kenyans.co.ke": "kenyans.co.ke",
  "Business Daily Africa": "businessdailyafrica.com",
  "Capital FM": "capitalfm.africa",
  "Nairobi Wire": "nairobiwire.com",
  AllAfrica: "allafrica.com",
  Africanews: "africanews.com",
  "Citizen Digital": "citizen.digital",
  "DW News": "dw.com",
  "France 24": "france24.com",
  NPR: "npr.org",
  "The New York Times": "nytimes.com",
  "Associated Press": "apnews.com",
  Reuters: "reuters.com",
  CNN: "cnn.com",
  Phoenix: "phoenixtv.com",
  "Google News": "news.google.com",
  "Sky News": "skynews.com",
  "CBC News": "cbc.ca",
  "ABC News Australia": "abc.net.au",
  CNA: "channelnewsasia.com",
  "Sky Sports": "skysports.com",
  TechCrunch: "techcrunch.com",
};

function newsPublisherLogo(source: string, articleUrl: string): string {
  let domain = newsPublisherLogoDomains[source];
  if (!domain) {
    try {
      domain = new URL(articleUrl).hostname.replace(/^www\\./, "");
    } catch {
      domain = "";
    }
  }
  return domain ? `https://www.google.com/s2/favicons?domain=${domain}&sz=96` : "";
}

const newsCountries =
  "Afghanistan|Albania|Algeria|Andorra|Angola|Antigua and Barbuda|Argentina|Armenia|Australia|Austria|Azerbaijan|Bahamas|Bahrain|Bangladesh|Barbados|Belarus|Belgium|Belize|Benin|Bhutan|Bolivia|Bosnia and Herzegovina|Botswana|Brazil|Brunei|Bulgaria|Burkina Faso|Burundi|Cabo Verde|Cambodia|Cameroon|Canada|Central African Republic|Chad|Chile|China|Colombia|Comoros|Congo|Costa Rica|Côte d’Ivoire|Croatia|Cuba|Cyprus|Czechia|Democratic Republic of the Congo|Denmark|Djibouti|Dominica|Dominican Republic|Ecuador|Egypt|El Salvador|Equatorial Guinea|Eritrea|Estonia|Eswatini|Ethiopia|Fiji|Finland|France|Gabon|Gambia|Georgia|Germany|Ghana|Greece|Grenada|Guatemala|Guinea|Guinea-Bissau|Guyana|Haiti|Honduras|Hungary|Iceland|India|Indonesia|Iran|Iraq|Ireland|Israel|Italy|Jamaica|Japan|Jordan|Kazakhstan|Kenya|Kiribati|Kuwait|Kyrgyzstan|Laos|Latvia|Lebanon|Lesotho|Liberia|Libya|Liechtenstein|Lithuania|Luxembourg|Madagascar|Malawi|Malaysia|Maldives|Mali|Malta|Marshall Islands|Mauritania|Mauritius|Mexico|Micronesia|Moldova|Monaco|Mongolia|Montenegro|Morocco|Mozambique|Myanmar|Namibia|Nauru|Nepal|Netherlands|New Zealand|Nicaragua|Niger|Nigeria|North Korea|North Macedonia|Norway|Oman|Pakistan|Palau|Palestine|Panama|Papua New Guinea|Paraguay|Peru|Philippines|Poland|Portugal|Qatar|Romania|Russia|Rwanda|Saint Kitts and Nevis|Saint Lucia|Saint Vincent and the Grenadines|Samoa|San Marino|São Tomé and Príncipe|Saudi Arabia|Senegal|Serbia|Seychelles|Sierra Leone|Singapore|Slovakia|Slovenia|Solomon Islands|Somalia|South Africa|South Korea|South Sudan|Spain|Sri Lanka|Sudan|Suriname|Sweden|Switzerland|Syria|Taiwan|Tajikistan|Tanzania|Thailand|Timor-Leste|Togo|Tonga|Trinidad and Tobago|Tunisia|Türkiye|Turkmenistan|Tuvalu|Uganda|Ukraine|United Arab Emirates|United Kingdom|United States|Uruguay|Uzbekistan|Vanuatu|Vatican City|Venezuela|Vietnam|Yemen|Zambia|Zimbabwe".split(
    "|",
  );

const newsCountryCodes: Record<string, string> = {
  Afghanistan: "AF",
  Albania: "AL",
  Algeria: "DZ",
  Andorra: "AD",
  Angola: "AO",
  "Antigua and Barbuda": "AG",
  Argentina: "AR",
  Armenia: "AM",
  Australia: "AU",
  Austria: "AT",
  Azerbaijan: "AZ",
  Bahamas: "BS",
  Bahrain: "BH",
  Bangladesh: "BD",
  Barbados: "BB",
  Belarus: "BY",
  Belgium: "BE",
  Belize: "BZ",
  Benin: "BJ",
  Bhutan: "BT",
  Bolivia: "BO",
  "Bosnia and Herzegovina": "BA",
  Botswana: "BW",
  Brazil: "BR",
  Brunei: "BN",
  Bulgaria: "BG",
  "Burkina Faso": "BF",
  Burundi: "BI",
  "Cabo Verde": "CV",
  Cambodia: "KH",
  Cameroon: "CM",
  Canada: "CA",
  "Central African Republic": "CF",
  Chad: "TD",
  Chile: "CL",
  China: "CN",
  Colombia: "CO",
  Comoros: "KM",
  Congo: "CG",
  "Costa Rica": "CR",
  "Côte d’Ivoire": "CI",
  Croatia: "HR",
  Cuba: "CU",
  Cyprus: "CY",
  Czechia: "CZ",
  "Democratic Republic of the Congo": "CD",
  Denmark: "DK",
  Djibouti: "DJ",
  Dominica: "DM",
  "Dominican Republic": "DO",
  Ecuador: "EC",
  Egypt: "EG",
  "El Salvador": "SV",
  "Equatorial Guinea": "GQ",
  Eritrea: "ER",
  Estonia: "EE",
  Eswatini: "SZ",
  Ethiopia: "ET",
  Fiji: "FJ",
  Finland: "FI",
  France: "FR",
  Gabon: "GA",
  Gambia: "GM",
  Georgia: "GE",
  Germany: "DE",
  Ghana: "GH",
  Greece: "GR",
  Grenada: "GD",
  Guatemala: "GT",
  Guinea: "GN",
  "Guinea-Bissau": "GW",
  Guyana: "GY",
  Haiti: "HT",
  Honduras: "HN",
  Hungary: "HU",
  Iceland: "IS",
  India: "IN",
  Indonesia: "ID",
  Iran: "IR",
  Iraq: "IQ",
  Ireland: "IE",
  Israel: "IL",
  Italy: "IT",
  Jamaica: "JM",
  Japan: "JP",
  Jordan: "JO",
  Kazakhstan: "KZ",
  Kenya: "KE",
  Kiribati: "KI",
  Kuwait: "KW",
  Kyrgyzstan: "KG",
  Laos: "LA",
  Latvia: "LV",
  Lebanon: "LB",
  Lesotho: "LS",
  Liberia: "LR",
  Libya: "LY",
  Liechtenstein: "LI",
  Lithuania: "LT",
  Luxembourg: "LU",
  Madagascar: "MG",
  Malawi: "MW",
  Malaysia: "MY",
  Maldives: "MV",
  Mali: "ML",
  Malta: "MT",
  "Marshall Islands": "MH",
  Mauritania: "MR",
  Mauritius: "MU",
  Mexico: "MX",
  Micronesia: "FM",
  Moldova: "MD",
  Monaco: "MC",
  Mongolia: "MN",
  Montenegro: "ME",
  Morocco: "MA",
  Mozambique: "MZ",
  Myanmar: "MM",
  Namibia: "NA",
  Nauru: "NR",
  Nepal: "NP",
  Netherlands: "NL",
  "New Zealand": "NZ",
  Nicaragua: "NI",
  Niger: "NE",
  Nigeria: "NG",
  "North Korea": "KP",
  "North Macedonia": "MK",
  Norway: "NO",
  Oman: "OM",
  Pakistan: "PK",
  Palau: "PW",
  Palestine: "PS",
  Panama: "PA",
  "Papua New Guinea": "PG",
  Paraguay: "PY",
  Peru: "PE",
  Philippines: "PH",
  Poland: "PL",
  Portugal: "PT",
  Qatar: "QA",
  Romania: "RO",
  Russia: "RU",
  Rwanda: "RW",
  "Saint Kitts and Nevis": "KN",
  "Saint Lucia": "LC",
  "Saint Vincent and the Grenadines": "VC",
  Samoa: "WS",
  "San Marino": "SM",
  "São Tomé and Príncipe": "ST",
  "Saudi Arabia": "SA",
  Senegal: "SN",
  Serbia: "RS",
  Seychelles: "SC",
  "Sierra Leone": "SL",
  Singapore: "SG",
  Slovakia: "SK",
  Slovenia: "SI",
  "Solomon Islands": "SB",
  Somalia: "SO",
  "South Africa": "ZA",
  "South Korea": "KR",
  "South Sudan": "SS",
  Spain: "ES",
  "Sri Lanka": "LK",
  Sudan: "SD",
  Suriname: "SR",
  Sweden: "SE",
  Switzerland: "CH",
  Syria: "SY",
  Taiwan: "TW",
  Tajikistan: "TJ",
  Tanzania: "TZ",
  Thailand: "TH",
  "Timor-Leste": "TL",
  Togo: "TG",
  Tonga: "TO",
  "Trinidad and Tobago": "TT",
  Tunisia: "TN",
  Türkiye: "TR",
  Turkmenistan: "TM",
  Tuvalu: "TV",
  Uganda: "UG",
  Ukraine: "UA",
  "United Arab Emirates": "AE",
  "United Kingdom": "GB",
  "United States": "US",
  Uruguay: "UY",
  Uzbekistan: "UZ",
  Vanuatu: "VU",
  "Vatican City": "VA",
  Venezuela: "VE",
  Vietnam: "VN",
  Yemen: "YE",
  Zambia: "ZM",
  Zimbabwe: "ZW",
};

function newsCountryFlag(country: string) {
  const code = newsCountryCodes[country];
  if (!code) return "🌐";
  return String.fromCodePoint(...[...code].map((letter) => 127397 + letter.charCodeAt(0)));
}

let newsWhooshAudioContext: AudioContext | null = null;
let newsAmbientOscillators: OscillatorNode[] = [];
let newsAmbientGain: GainNode | null = null;

function stopNewsAmbient() {
  const audioContext = newsWhooshAudioContext;
  if (!audioContext || !newsAmbientGain) return;
  const gain = newsAmbientGain;
  const oscillators = [...newsAmbientOscillators];
  newsAmbientGain = null;
  newsAmbientOscillators = [];
  gain.gain.cancelScheduledValues(audioContext.currentTime);
  gain.gain.setTargetAtTime(0.0001, audioContext.currentTime, 0.12);
  oscillators.forEach((oscillator) => {
    try {
      oscillator.stop(audioContext.currentTime + 0.5);
    } catch {
      // An oscillator may already have stopped.
    }
  });
  window.setTimeout(() => {
    gain.disconnect();
    oscillators.forEach((oscillator) => oscillator.disconnect());
  }, 700);
}

function startNewsAmbient(category?: string) {
  try {
    stopNewsAmbient();
    const audioContext = newsWhooshAudioContext ?? (newsWhooshAudioContext = new AudioContext());
    if (audioContext.state === "suspended") void audioContext.resume();

    // Original, quiet synthesized news bed; the tone changes with the story desk.
    const tones =
      category === "SPORTS"
        ? [146.83, 220, 293.66]
        : category === "TECHNOLOGY & BUSINESS"
          ? [174.61, 261.63, 349.23]
          : [130.81, 196, 261.63];
    const master = audioContext.createGain();
    master.gain.setValueAtTime(0.0001, audioContext.currentTime);
    master.gain.setTargetAtTime(0.014, audioContext.currentTime, 0.8);
    master.connect(audioContext.destination);
    newsAmbientGain = master;

    newsAmbientOscillators = tones.map((frequency, index) => {
      const oscillator = audioContext.createOscillator();
      const voiceGain = audioContext.createGain();
      oscillator.type = index === 1 ? "triangle" : "sine";
      oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
      voiceGain.gain.setValueAtTime(index === 0 ? 0.42 : 0.2, audioContext.currentTime);
      oscillator.connect(voiceGain);
      voiceGain.connect(master);
      oscillator.start();
      return oscillator;
    });
  } catch {
    // Reading remains available if audio is blocked or unsupported.
  }
}

function playNewsWhoosh() {
  try {
    const audioContext = newsWhooshAudioContext ?? (newsWhooshAudioContext = new AudioContext());
    if (audioContext.state === "suspended") void audioContext.resume();
    const duration = 1.35;
    const frameCount = Math.ceil(audioContext.sampleRate * duration);
    const buffer = audioContext.createBuffer(1, frameCount, audioContext.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let index = 0; index < frameCount; index += 1) {
      channel[index] = (Math.random() * 2 - 1) * (1 - index / frameCount);
    }
    const source = audioContext.createBufferSource();
    source.buffer = buffer;
    const filter = audioContext.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(420, audioContext.currentTime);
    filter.frequency.exponentialRampToValueAtTime(5200, audioContext.currentTime + 0.42);
    filter.frequency.exponentialRampToValueAtTime(380, audioContext.currentTime + duration);
    const gain = audioContext.createGain();
    const compressor = audioContext.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-12, audioContext.currentTime);
    compressor.knee.setValueAtTime(8, audioContext.currentTime);
    compressor.ratio.setValueAtTime(8, audioContext.currentTime);
    compressor.attack.setValueAtTime(0.003, audioContext.currentTime);
    compressor.release.setValueAtTime(0.18, audioContext.currentTime);
    gain.gain.setValueAtTime(0.001, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.58, audioContext.currentTime + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(compressor);
    compressor.connect(audioContext.destination);
    source.onended = () => {
      source.disconnect();
      filter.disconnect();
      gain.disconnect();
      compressor.disconnect();
    };
    source.start();
    source.stop(audioContext.currentTime + duration);
  } catch {
    // The visual transition still works when browser audio is unavailable.
  }
}

function shortNewsHeadline(title: string) {
  const clean = title.replace(/\s+/g, " ").trim();
  if (clean.length <= 88) return clean;
  const shortened = clean.slice(0, 85);
  const lastSpace = shortened.lastIndexOf(" ");
  return `${shortened.slice(0, lastSpace > 55 ? lastSpace : 85).trimEnd()}…`;
}

async function downloadNewsVideo(videoUrl: string, title: string) {
  const safeName =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) || "atfun-news-video";
  try {
    const response = await fetch(videoUrl);
    if (!response.ok) throw new Error("Video download failed");
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = `${safeName}.mp4`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    toast.success("Full video download started.");
  } catch {
    window.open(videoUrl, "_blank", "noopener,noreferrer");
    toast.info(
      "Opened the original video. Use the video player's download or save option if available.",
    );
  }
}

function NewsPhotoMotion({ src, title }: { src: string; title: string }) {
  return (
    <div className="relative flex min-h-[220px] max-h-[70svh] w-full items-center justify-center overflow-hidden bg-black">
      <img
        src={src}
        alt={title}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={(event) => {
          event.currentTarget.style.display = "none";
          const fallback = event.currentTarget.parentElement?.querySelector(
            "[data-newsroom-fallback]",
          );
          if (fallback instanceof HTMLElement) fallback.style.display = "flex";
        }}
        className="relative block h-auto max-h-[70svh] w-full object-contain"
      />
      <div data-newsroom-fallback style={{ display: "none" }} className="min-h-[220px] w-full">
        <NewsroomFallback />
      </div>
    </div>
  );
}

function ATFUNSocialBranding() {
  const iconClass = "h-4 w-4 shrink-0 text-white";
  return (
    <div
      role="img"
      aria-label="Find ATFUN on Facebook, Instagram, TikTok, YouTube, X, Snapchat and Threads"
      className="flex min-h-9 w-full items-center justify-center gap-2 bg-blue-800 px-2 py-2 text-white sm:gap-3"
    >
      <svg viewBox="0 0 24 24" className={iconClass} aria-hidden="true">
        <path
          fill="currentColor"
          d="M13.5 21v-8h2.7l.4-3.1h-3.1v-2c0-.9.3-1.5 1.6-1.5h1.7V3.6c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.1H7.3V13h2.8v8z"
        />
      </svg>
      <svg
        viewBox="0 0 24 24"
        className={iconClass}
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.7" r="1" fill="currentColor" stroke="none" />
      </svg>
      <svg viewBox="0 0 24 24" className={iconClass} aria-hidden="true">
        <path
          fill="currentColor"
          d="M16.7 3c.3 2.3 1.6 3.7 3.8 3.9v3.2a8.2 8.2 0 0 1-3.8-1.1v6.5a6.3 6.3 0 1 1-6.3-6.3c.4 0 .8 0 1.2.1v3.3a3 3 0 1 0 1.8 2.8V3z"
        />
      </svg>
      <svg viewBox="0 0 24 24" className={iconClass} aria-hidden="true">
        <path
          fill="currentColor"
          d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8ZM9.7 15.5v-7l6 3.5z"
        />
      </svg>
      <svg viewBox="0 0 24 24" className={iconClass} aria-hidden="true">
        <path
          fill="currentColor"
          d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3L12 14.8 5.7 22H2.5l7.3-8.4L1.8 2h6.5l4.5 6.7zm-1.1 18h1.7L7.3 3.9H5.5z"
        />
      </svg>
      <svg viewBox="0 0 24 24" className={iconClass} aria-hidden="true">
        <path
          fill="currentColor"
          d="M12 2.2c-4.1 0-6.3 3-6.3 6.6 0 1.1.2 2.1.5 3.1-.5.5-1.4.9-2.4 1.1-.5.1-.8.6-.5 1 .7 1.1 2 1.6 3.3 1.6 1.1 2.7 3.1 4.2 5.4 4.2s4.3-1.5 5.4-4.2c1.3 0 2.6-.5 3.3-1.6.3-.4 0-.9-.5-1-1-.2-1.9-.6-2.4-1.1.3-1 .5-2 .5-3.1 0-3.6-2.2-6.6-6.3-6.6Z"
        />
      </svg>
      <svg
        viewBox="0 0 24 24"
        className={iconClass}
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M19.5 8.5c0-3.8-2.8-6.5-6.8-6.5-4.2 0-7.5 3.1-7.5 7.4 0 4.2 2.7 7.1 6.4 7.1 1.8 0 3.1-.8 4-2.2" />
        <path d="M16 8.5v4.8c0 1.4.8 2.2 2 2.2 1.8 0 3-2 3-5 0-5.3-3.8-9-9.2-9C6.4 1.5 2 5.9 2 11.5c0 5.8 4.2 10 10 10 2.2 0 4.1-.5 5.8-1.6" />
        <path d="M16 8.5c-.7-1-1.7-1.5-3-1.5-2.2 0-3.8 1.7-3.8 4s1.4 3.8 3.4 3.8c1.4 0 2.6-.8 3.4-2.2" />
      </svg>
      <span className="ml-1 text-xs font-black tracking-[0.16em]">ATFUN</span>
    </div>
  );
}

function NewsroomFallback() {
  return (
    <div
      role="img"
      aria-label="Soft clouds drifting slowly across an open sky"
      className="atfun-news-sky relative flex min-h-[220px] w-full items-center justify-center overflow-hidden"
    >
      <div className="atfun-news-sky-cloud atfun-news-sky-cloud-one" />
      <div className="atfun-news-sky-cloud atfun-news-sky-cloud-two" />
      <div className="atfun-news-sky-cloud atfun-news-sky-cloud-three" />
      <div className="atfun-news-sky-cloud atfun-news-sky-cloud-four" />
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-sky-300/20 to-transparent" />
      <span className="relative z-10 rounded-full border border-white/40 bg-sky-900/15 px-3 py-1 text-[10px] font-semibold tracking-[0.22em] text-white/85 shadow-sm backdrop-blur-[2px]">
        ATFUN NEWS
      </span>
    </div>
  );
}

function NewsUpdatesCenter() {
  const { userId } = Route.useRouteContext();
  const savedNewsStorageKey = `atfun_saved_news_alerts_${userId}`;
  const [searchQuery, setSearchQuery] = useState("");
  const [newsSearchOpen, setNewsSearchOpen] = useState(false);
  const [fullScreenStartId, setFullScreenStartId] = useState<string | null>(null);
  const [countrySearch, setCountrySearch] = useState("");
  const [selectedNewsCountry, setSelectedNewsCountry] = useState("");
  const [countryPickerOpen, setCountryPickerOpen] = useState(false);
  const [activeNewsTab, setActiveNewsTab] = useState<
    "ALL" | "SAVED" | "SPORTS" | "TRENDING" | "TECHNOLOGY & BUSINESS" | "CELEBRITY GOSSIP"
  >("ALL");
  const [savedNewsIds, setSavedNewsIds] = useState<string[]>([]);
  const [news, setNews] = useState<LiveNewsItem[]>(() => {
    try {
      const cached = window.localStorage.getItem("atfun_news_headlines_cache_v1");
      const parsed = cached ? JSON.parse(cached) : [];
      return Array.isArray(parsed) ? filterRecentNewsItems(parsed as LiveNewsItem[]) : [];
    } catch {
      return [];
    }
  });
  const [loading, setLoading] = useState(() => {
    try {
      const cached = window.localStorage.getItem("atfun_news_headlines_cache_v1");
      return !cached || !Array.isArray(JSON.parse(cached)) || JSON.parse(cached).length === 0;
    } catch {
      return true;
    }
  });
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [newsIsStale, setNewsIsStale] = useState(false);
  const [likedNews, setLikedNews] = useState<string[]>([]);
  const [expandedNewsIds, setExpandedNewsIds] = useState<string[]>([]);
  const [fullScreenNews, setFullScreenNews] = useState<LiveNewsItem | null>(null);
  const [expandedNewsExplanation, setExpandedNewsExplanation] = useState<LiveNewsItem | null>(null);
  const fullScreenNewsScrollRef = useRef<HTMLDivElement | null>(null);
  const [commentingNews, setCommentingNews] = useState<LiveNewsItem | null>(null);
  const [newsComments, setNewsComments] = useState<
    Array<{
      id: string;
      user_id: string;
      body: string;
      created_at: string;
      username: string;
      display_name: string | null;
    }>
  >([]);
  const [newsCommentBody, setNewsCommentBody] = useState("");
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentSending, setCommentSending] = useState(false);
  const [currentCommentUserId, setCurrentCommentUserId] = useState<string | null>(null);
  async function shareNews(item: LiveNewsItem) {
    const shareUrl = item.url || window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({
          title: item.title,
          text: item.title,
          url: shareUrl,
        });
      } else {
        await navigator.clipboard.writeText(`${item.title} ${shareUrl}`);
        toast.success("News link copied.");
      }
    } catch (shareError) {
      if ((shareError as Error)?.name !== "AbortError") toast.error("Unable to share this news.");
    }
  }

  useEffect(() => {
    if (!commentingNews) {
      setNewsComments([]);
      setNewsCommentBody("");
      return;
    }
    let active = true;
    setCommentsLoading(true);
    void (async () => {
      const { data: authData } = await supabase.auth.getUser();
      if (!active) return;
      const userId = authData.user?.id ?? null;
      setCurrentCommentUserId(userId);
      const { data, error } = await (supabase as any)
        .from("news_alert_comments")
        .select("id, user_id, body, created_at")
        .eq("news_item_id", commentingNews.id)
        .order("created_at", { ascending: true });
      if (!active) return;
      if (error) {
        toast.error("Could not load comments. Please try again.");
        setNewsComments([]);
        setCommentsLoading(false);
        return;
      }
      const userIds = [...new Set((data ?? []).map((row: { user_id: string }) => row.user_id))];
      const { data: profiles } = userIds.length
        ? await supabase.from("profiles").select("id, username, display_name").in("id", userIds)
        : { data: [] };
      if (!active) return;
      const profileMap = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
      setNewsComments(
        (data ?? []).map(
          (row: { id: string; user_id: string; body: string; created_at: string }) => {
            const profile = profileMap.get(row.user_id);
            return {
              ...row,
              username: profile?.username || "ATFUN USER",
              display_name: profile?.display_name || null,
            };
          },
        ),
      );
      setCommentsLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [commentingNews?.id]);

  async function submitNewsComment() {
    const body = newsCommentBody.trim();
    if (!body || !commentingNews || commentSending) return;
    const { data: authData } = await supabase.auth.getUser();
    const userId = authData.user?.id;
    if (!userId) {
      toast.error("Please sign in to comment.");
      return;
    }
    setCommentSending(true);
    const { data, error } = await (supabase as any)
      .from("news_alert_comments")
      .insert({ news_item_id: commentingNews.id, user_id: userId, body })
      .select("id, user_id, body, created_at")
      .single();
    if (error) {
      toast.error(error.message || "Your comment could not be posted.");
      setCommentSending(false);
      return;
    }
    const { data: profile } = await supabase
      .from("profiles")
      .select("username, display_name")
      .eq("id", userId)
      .maybeSingle();
    setNewsComments((current) => [
      ...current,
      {
        ...data,
        username: profile?.username || "ATFUN USER",
        display_name: profile?.display_name || null,
      },
    ]);
    setNewsCommentBody("");
    setCommentSending(false);
    toast.success("Comment posted.");
  }

  useEffect(() => {
    let active = true;
    const loadNews = async (manual = false) => {
      if (manual) setRefreshing(true);
      else if (news.length === 0) setLoading(true);
      setError("");
      try {
        const result = await getPublicNews();
        if (!active) return;
        const nextItems = Array.isArray(result.items)
          ? filterRecentNewsItems(result.items as LiveNewsItem[])
          : [];
        setNews(nextItems);
        if (nextItems.length) {
          try {
            window.localStorage.setItem("atfun_news_headlines_cache_v1", JSON.stringify(nextItems));
          } catch {
            // Keep the live feed usable when device storage is full or unavailable.
          }
        }
        setNewsIsStale(Boolean(result.stale));
        if (!result.items?.length)
          setError(
            "Live news feeds are temporarily unavailable. Please check your connection and try again.",
          );
      } catch {
        if (!active) return;
        setError("Live news could not be reached. Please check your connection and try again.");
      } finally {
        if (active) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };
    void loadNews();
    const timer = window.setInterval(() => void loadNews(true), 60 * 1000);
    const onVisible = () => {
      if (document.visibilityState === "visible") void loadNews(true);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  const filteredNews = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    let items = news.filter(
      (item) => !query || [item.title, item.source].join(" ").toLowerCase().includes(query),
    );
    if (activeNewsTab === "SAVED") {
      items = items.filter((item) => savedNewsIds.includes(item.id));
    } else if (["SPORTS", "TECHNOLOGY & BUSINESS", "CELEBRITY GOSSIP"].includes(activeNewsTab)) {
      items = items.filter((item) => item.category === activeNewsTab);
    } else if (activeNewsTab === "TRENDING") {
      items = [...items].sort((a, b) => {
        const score = (item: LiveNewsItem) => {
          const metrics = item as LiveNewsItem & {
            trendingScore?: number;
            views?: number;
            shares?: number;
            likes?: number;
          };
          return Number(
            metrics.trendingScore ??
              metrics.views ??
              Number(metrics.likes || 0) + Number(metrics.shares || 0),
          );
        };
        const scoreDifference = score(b) - score(a);
        return scoreDifference || Date.parse(b.publishedAt) - Date.parse(a.publishedAt);
      });
    }
    if (selectedNewsCountry) {
      items = items.filter((item) =>
        (item.title + " " + item.source).toLowerCase().includes(selectedNewsCountry.toLowerCase()),
      );
    }
    return items;
  }, [news, searchQuery, activeNewsTab, savedNewsIds, selectedNewsCountry]);

  useEffect(() => {
    let pendingId: string | null = null;
    try {
      pendingId = window.sessionStorage.getItem("atfun_open_news_alert_id");
    } catch {
      return;
    }
    if (!pendingId) return;
    const matchingItem = news.find((item) => item.id === pendingId);
    if (!matchingItem) return;
    window.sessionStorage.removeItem("atfun_open_news_alert_id");
    setActiveNewsTab("ALL");
    setSearchQuery("");
    setSelectedNewsCountry("");
    setFullScreenStartId(matchingItem.id);
    setFullScreenNews(matchingItem);
  }, [news]);

  useEffect(() => {
    if (!fullScreenStartId || !fullScreenNews) return;
    const container = fullScreenNewsScrollRef.current;
    const index = filteredNews.findIndex((story) => story.id === fullScreenStartId);
    if (container && index >= 0) container.scrollTop = index * container.clientHeight;
    setFullScreenStartId(null);
  }, [fullScreenStartId, fullScreenNews, filteredNews]);

  function refreshNews() {
    setRefreshing(true);
    setError("");
    void getPublicNews()
      .then((result) => {
        const nextItems = Array.isArray(result.items) ? (result.items as LiveNewsItem[]) : [];
        setNews(nextItems);
        if (nextItems.length) {
          try {
            window.localStorage.setItem("atfun_news_headlines_cache_v1", JSON.stringify(nextItems));
          } catch {
            // Keep the live feed usable when device storage is full or unavailable.
          }
        }
        setNewsIsStale(Boolean(result.stale));
        if (!result.items?.length)
          setError("Live news feeds are temporarily unavailable. Please try again shortly.");
      })
      .catch(() =>
        setError("Live news could not be reached. Please check your connection and try again."),
      )
      .finally(() => setRefreshing(false));
  }

  return (
    <section
      className={`w-full max-w-none px-0 pb-[calc(5.5rem+env(safe-area-inset-bottom))] ${newsSearchOpen ? "pt-[calc(7rem+env(safe-area-inset-top))]" : "pt-[calc(4.5rem+env(safe-area-inset-top))]"}`}
    >
      {!fullScreenNews && (
        <>
          <header className="fixed inset-x-0 top-[env(safe-area-inset-top)] z-[1100] flex min-h-14 items-center justify-center border-b border-blue-800 bg-blue-700 px-3 text-white shadow-sm">
            <Link
              to="/feed"
              aria-label="Back to ATFUN"
              className="absolute left-3 inline-flex size-10 items-center justify-center rounded-full text-white"
            >
              <ArrowLeft className="h-7 w-7" strokeWidth={3.2} />
            </Link>
            <h1 className="text-base font-semibold normal-case tracking-normal text-white">
              NEWS ALERTS
            </h1>
            <button
              type="button"
              onClick={() => setNewsSearchOpen((open) => !open)}
              aria-label={newsSearchOpen ? "Close news search" : "Open news search"}
              aria-expanded={newsSearchOpen}
              className="absolute right-3 grid size-10 place-items-center rounded-full text-white hover:bg-blue-800"
            >
              {newsSearchOpen ? (
                <X className="h-6 w-6" strokeWidth={3} />
              ) : (
                <Search className="h-6 w-6" strokeWidth={3} />
              )}
            </button>
          </header>
          {newsSearchOpen && (
            <div className="fixed inset-x-0 top-[calc(3.5rem+env(safe-area-inset-top))] z-[1095] border-b border-blue-700 bg-blue-800 p-3 text-white">
              <input
                type="search"
                autoFocus
                aria-label="Search news alerts"
                placeholder="SEARCH NEWS ALERTS"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="h-11 w-full rounded-xl border-2 border-blue-300 bg-blue-900 px-3 text-sm font-bold text-white outline-none placeholder:text-blue-100 focus:border-white"
              />
            </div>
          )}
        </>
      )}
      <div className="space-y-2 bg-white pt-2 dark:bg-black">
        {loading && (
          <p className="text-center text-xs font-semibold text-muted-foreground">
            Checking for live news…
          </p>
        )}
        {newsIsStale && (
          <p
            role="status"
            className="rounded-lg border border-amber-500/50 px-3 py-2 text-xs font-semibold text-amber-800 dark:text-amber-200"
          >
            Showing the latest successfully loaded headlines. Publisher feeds are temporarily
            unavailable; these stories may be out of date.
          </p>
        )}
        {error && (
          <p
            role="status"
            className="rounded-lg border border-amber-500/60 bg-amber-50 px-3 py-3 text-sm font-bold text-amber-950 dark:bg-amber-950/30 dark:text-amber-200"
          >
            {error}
          </p>
        )}
        {!loading && !filteredNews.length && !error && (
          <p className="py-10 text-center text-sm font-bold text-muted-foreground">
            {activeNewsTab === "SAVED"
              ? "You have not saved any news yet."
              : activeNewsTab === "SPORTS"
                ? "No sports news is available right now."
                : activeNewsTab === "TRENDING"
                  ? "No trending news is available right now."
                  : activeNewsTab === "CELEBRITY GOSSIP"
                    ? "No celebrity gossip headlines are available right now."
                    : "No news matches your search."}
          </p>
        )}
        <div className="grid grid-cols-2 items-stretch gap-0 px-0 pb-3">
          {filteredNews.map((item) => (
            <button
              key={item.id}
              type="button"
              data-news-id={item.id}
              onClick={() => {
                setFullScreenStartId(item.id);
                setFullScreenNews(item);
              }}
              aria-label={`Open news headline: ${item.title}`}
              className="flex h-[180px] min-w-0 flex-col overflow-hidden border-b border-r border-blue-800 bg-white p-0 text-left text-sm font-extrabold leading-snug dark:bg-black"
            >
              <span className="flex h-7 w-full shrink-0 items-center justify-between gap-1 bg-blue-700 px-2 text-[9px] font-black uppercase tracking-wide text-white">
                <span className="truncate">{item.source}</span>
                <span className="shrink-0">{new Date(item.publishedAt).toLocaleDateString()}</span>
              </span>
              <span className="relative min-h-0 flex-1 w-full overflow-hidden bg-slate-200 dark:bg-slate-900">
                {item.image ? (
                  <img
                    src={item.image}
                    alt=""
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                      const fallback = event.currentTarget.parentElement?.querySelector(
                        "[data-news-card-fallback]",
                      );
                      if (fallback instanceof HTMLElement) fallback.style.display = "flex";
                    }}
                    className="h-full w-full object-cover"
                  />
                ) : null}
                <span
                  data-news-card-fallback
                  style={{ display: item.image ? "none" : "flex" }}
                  className="absolute inset-0 items-center justify-center"
                >
                  <NewsroomFallback />
                </span>
              </span>
              <span className="flex min-h-[54px] w-full shrink-0 items-center bg-blue-700 px-2 py-1.5 text-left text-[11px] font-black leading-tight text-white">
                <span className="line-clamp-3 break-words">
                  {item.title?.trim() || "HEADLINE UNAVAILABLE"}
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>
      {fullScreenNews && (
        <div
          className="fixed inset-0 z-[140] flex flex-col bg-black text-white"
          role="dialog"
          aria-modal="true"
          aria-label="Full-screen news. Swipe up or down to change stories."
        >
          <div className="pointer-events-none absolute left-0 top-0 z-30 p-3 pt-[calc(env(safe-area-inset-top)+0.5rem)]">
            <button
              type="button"
              onClick={() => setFullScreenNews(null)}
              aria-label="Back to news alerts"
              className="pointer-events-auto grid size-11 place-items-center rounded-full bg-black/65 text-white shadow-lg"
            >
              <ArrowLeft className="h-7 w-7" strokeWidth={3.2} />
            </button>
          </div>
          <div
            ref={fullScreenNewsScrollRef}
            className="min-h-0 flex-1 snap-y snap-mandatory overflow-y-auto overscroll-y-contain touch-pan-y [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            onScroll={(event) => {
              const container = event.currentTarget;
              if (!container.clientHeight) return;
              const index = Math.max(
                0,
                Math.min(
                  filteredNews.length - 1,
                  Math.round(container.scrollTop / container.clientHeight),
                ),
              );
              const nextStory = filteredNews[index];
              if (nextStory && nextStory.id !== fullScreenNews.id) {
                setExpandedNewsExplanation(null);
                setFullScreenNews(nextStory);
              }
            }}
          >
            {filteredNews.map((story) => (
              <section
                key={story.id}
                className="relative flex h-full min-h-full snap-start snap-always flex-col bg-black"
                aria-label={story.title}
              >
                <div className="flex min-h-10 shrink-0 items-center justify-between gap-2 bg-blue-700 px-4 pt-[env(safe-area-inset-top)] text-white">
                  <span className="truncate text-xs font-black uppercase tracking-wide">
                    {story.source}
                  </span>
                  <span className="shrink-0 text-[10px] font-bold">
                    {new Date(story.publishedAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden">
                  {story.videoUrl ? (
                    <video
                      src={story.videoUrl}
                      controls
                      playsInline
                      preload="metadata"
                      poster={story.image || undefined}
                      className="h-full max-h-full w-full bg-black object-contain"
                    />
                  ) : story.image ? (
                    <img
                      src={story.image}
                      alt={story.title}
                      className="h-full max-h-full w-full object-contain"
                    />
                  ) : (
                    <div className="w-full">
                      <NewsroomFallback />
                    </div>
                  )}
                  <img
                    src={atfunLogo}
                    alt="ATFUN watermark"
                    className="pointer-events-none absolute left-1/2 top-1/2 z-10 h-[min(72vw,460px)] w-[min(72vw,460px)] -translate-x-1/2 -translate-y-1/2 object-contain opacity-25"
                  />
                  <img
                    src={atfunLogo}
                    alt="ATFUN logo"
                    className="pointer-events-none absolute right-3 top-3 z-20 h-11 w-11 object-contain drop-shadow-lg"
                  />
                </div>
                <div className="shrink-0 bg-blue-700 px-4 pb-3 pt-3 text-white">
                  <h2 className="font-sans text-base font-black leading-snug text-white">
                    {story.title?.trim() || "HEADLINE UNAVAILABLE"}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setExpandedNewsExplanation(story)}
                    className="mt-2 inline-flex min-h-9 items-center self-start rounded-md border border-white/70 bg-white/10 px-3 text-xs font-black uppercase tracking-wide text-white"
                    aria-label={`See more about: ${story.title}`}
                  >
                    SEE MORE
                  </button>
                  <p className="mt-2 text-[10px] font-bold text-blue-100">
                    {new Date(story.publishedAt).toLocaleDateString()}
                  </p>
                  <div className="mt-3 flex min-h-12 items-center justify-between gap-1 border-t border-white/20 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        setLikedNews((current) =>
                          current.includes(story.id)
                            ? current.filter((id) => id !== story.id)
                            : [...current, story.id],
                        )
                      }
                      aria-pressed={likedNews.includes(story.id)}
                      className="flex min-h-11 flex-1 items-center justify-center gap-1 text-[11px] font-black"
                    >
                      <Heart
                        className={`h-5 w-5 ${likedNews.includes(story.id) ? "fill-current text-red-500" : "text-white"}`}
                      />{" "}
                      LIKE
                    </button>
                    <button
                      type="button"
                      onClick={() => setCommentingNews(story)}
                      className="flex min-h-11 flex-1 items-center justify-center gap-1 text-[11px] font-black"
                    >
                      <MessageCircle className="h-5 w-5" /> COMMENT
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSavedNews(story.id)}
                      aria-pressed={savedNewsIds.includes(story.id)}
                      className="flex min-h-11 flex-1 items-center justify-center gap-1 text-[11px] font-black"
                    >
                      <Bookmark
                        className={`h-5 w-5 ${savedNewsIds.includes(story.id) ? "fill-current text-yellow-300" : "text-white"}`}
                      />{" "}
                      SAVE
                    </button>
                    {story.videoUrl && (
                      <button
                        type="button"
                        onClick={() => void downloadNewsVideo(story.videoUrl!, story.title)}
                        className="flex min-h-11 flex-1 items-center justify-center gap-1 text-[11px] font-black"
                      >
                        <Download className="h-5 w-5" /> VIDEO
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void shareNews(story)}
                      className="flex min-h-11 flex-1 items-center justify-center gap-1 text-[11px] font-black"
                    >
                      <Share2 className="h-5 w-5" /> SHARE
                    </button>
                  </div>
                  <ATFUNSocialBranding />
                </div>
              </section>
            ))}
          </div>
          {expandedNewsExplanation && (
            <div className="fixed inset-0 z-[180] flex items-end bg-black/65" role="presentation">
              <section
                className="flex max-h-[75dvh] min-h-[35dvh] w-full flex-col overflow-hidden rounded-t-2xl border-t-2 border-blue-300 bg-blue-700 text-white shadow-2xl"
                role="dialog"
                aria-modal="true"
                aria-label="News explanation"
              >
                <header className="flex min-h-14 shrink-0 items-center justify-between gap-3 border-b border-white/20 px-4">
                  <h2 className="text-sm font-black uppercase tracking-wide">NEWS EXPLANATION</h2>
                  <button
                    type="button"
                    onClick={() => setExpandedNewsExplanation(null)}
                    aria-label="Close news explanation"
                    className="grid size-10 shrink-0 place-items-center rounded-full text-white hover:bg-blue-800"
                  >
                    <X className="h-7 w-7" strokeWidth={3} />
                  </button>
                </header>
                <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
                  <h3 className="text-base font-black leading-snug">
                    {expandedNewsExplanation.title}
                  </h3>
                  <p className="mt-3 whitespace-pre-wrap break-words text-sm font-medium leading-relaxed text-blue-50">
                    {expandedNewsExplanation.summary
                      ?.replace(/<[^>]*>/g, " ")
                      .replace(/\s+/g, " ")
                      .trim() || "A detailed explanation is not available for this news item yet."}
                  </p>
                  <p className="mt-4 text-[11px] font-bold uppercase text-blue-200">
                    Source: {expandedNewsExplanation.source}
                  </p>
                </div>
              </section>
            </div>
          )}
        </div>
      )}
      {commentingNews && (
        <div
          className="fixed inset-0 z-[110] flex flex-col bg-black/70 p-0 sm:items-center sm:justify-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="News comments"
        >
          <section className="mt-auto flex h-[82dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-blue-700 bg-white text-neutral-950 shadow-2xl dark:bg-neutral-950 dark:text-white sm:mt-0 sm:h-[min(760px,85dvh)] sm:rounded-2xl">
            <header className="flex min-h-14 shrink-0 items-center justify-between bg-blue-700 px-4 text-white">
              <div className="min-w-0">
                <h2 className="text-sm font-black">NEWS COMMENTS</h2>
                <p className="truncate text-[11px] font-semibold text-blue-100">
                  {commentingNews.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCommentingNews(null)}
                aria-label="Close comments"
                className="grid size-10 shrink-0 place-items-center rounded-full"
              >
                <X className="h-6 w-6" strokeWidth={3} />
              </button>
            </header>
            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
              {commentsLoading ? (
                <p className="py-8 text-center text-sm font-bold text-muted-foreground">
                  Loading comments…
                </p>
              ) : newsComments.length === 0 ? (
                <p className="py-8 text-center text-sm font-bold text-muted-foreground">
                  No comments yet. Be the first to comment.
                </p>
              ) : (
                newsComments.map((comment) => (
                  <article
                    key={comment.id}
                    className="rounded-xl border border-neutral-200 p-3 dark:border-neutral-800"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-black">
                        {comment.display_name || comment.username}
                      </span>
                      <time className="shrink-0 text-[10px] font-semibold text-muted-foreground">
                        {new Date(comment.created_at).toLocaleString()}
                      </time>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm font-medium">
                      {comment.body}
                    </p>
                  </article>
                ))
              )}
            </div>
            <form
              className="shrink-0 border-t border-neutral-200 bg-white p-3 dark:border-neutral-800 dark:bg-neutral-950"
              onSubmit={(event) => {
                event.preventDefault();
                void submitNewsComment();
              }}
            >
              <div className="flex items-end gap-2">
                <textarea
                  value={newsCommentBody}
                  onChange={(event) => setNewsCommentBody(event.target.value.slice(0, 5000))}
                  placeholder="WRITE A COMMENT…"
                  rows={2}
                  maxLength={5000}
                  className="min-h-11 max-h-32 min-w-0 flex-1 resize-y rounded-xl border border-neutral-300 bg-transparent px-3 py-2 text-sm font-semibold outline-none focus:border-blue-600 dark:border-neutral-700"
                />
                <button
                  type="submit"
                  disabled={!newsCommentBody.trim() || commentSending}
                  className="min-h-11 rounded-xl bg-blue-700 px-4 text-xs font-black text-white disabled:opacity-50"
                >
                  {commentSending ? "POSTING…" : "POST"}
                </button>
              </div>
              {!currentCommentUserId && (
                <p className="mt-2 text-[11px] font-semibold text-muted-foreground">
                  Sign in to post a comment.
                </p>
              )}
            </form>
          </section>
        </div>
      )}
      {!fullScreenNews && (
        <nav
          aria-label="News sections"
          className="fixed inset-x-0 bottom-0 z-[1200] w-full border-t-2 border-blue-800 bg-blue-700 px-2 pb-[calc(env(safe-area-inset-bottom)+6px)] pt-2 text-white shadow-[0_-4px_16px_rgba(0,0,0,0.18)]"
        >
          <div className="flex items-center justify-between gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {(
              [
                "ALL",
                "SAVED",
                "SPORTS",
                "TRENDING",
                "TECHNOLOGY & BUSINESS",
                "CELEBRITY GOSSIP",
              ] as const
            ).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveNewsTab(tab)}
                aria-pressed={activeNewsTab === tab}
                className={`min-h-11 shrink-0 rounded-lg px-2 text-[9px] font-black tracking-wide ${activeNewsTab === tab ? "bg-white text-blue-800" : "text-white hover:bg-blue-800"}`}
              >
                {tab}
                {tab === "SAVED" && savedNewsIds.length ? ` (${savedNewsIds.length})` : ""}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setCountrySearch("");
                setCountryPickerOpen(true);
              }}
              aria-haspopup="dialog"
              aria-expanded={countryPickerOpen}
              className="min-h-11 shrink-0 rounded-lg bg-blue-800 px-2 text-[9px] font-black text-white"
            >
              {selectedNewsCountry
                ? newsCountryFlag(selectedNewsCountry) + " " + selectedNewsCountry
                : "COUNTRY"}
            </button>
          </div>
        </nav>
      )}
      {countryPickerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Choose a country"
          className="fixed inset-0 z-[1200] flex h-[100dvh] w-full flex-col bg-background text-foreground"
        >
          <header className="flex min-h-14 shrink-0 items-center gap-3 border-b border-blue-700 bg-blue-700 px-3 text-white">
            <button
              type="button"
              onClick={() => setCountryPickerOpen(false)}
              aria-label="Close country selector"
              className="grid size-10 shrink-0 place-items-center"
            >
              <ArrowLeft className="h-7 w-7" strokeWidth={3} />
            </button>
            <h2 className="text-base font-black">SELECT COUNTRY</h2>
          </header>
          <div className="border-b border-blue-700 p-3">
            <input
              type="search"
              autoFocus
              value={countrySearch}
              onChange={(event) => setCountrySearch(event.target.value)}
              placeholder="SEARCH COUNTRY"
              aria-label="Search countries"
              className="h-12 w-full rounded-xl border-2 border-blue-700 bg-background px-3 font-bold text-foreground outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <button
              type="button"
              onClick={() => {
                setSelectedNewsCountry("");
                setCountryPickerOpen(false);
              }}
              className={
                "flex min-h-12 w-full items-center justify-between border-b border-border px-4 text-left font-bold " +
                (!selectedNewsCountry
                  ? "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-200"
                  : "")
              }
            >
              <span className="flex items-center gap-3">
                <span aria-hidden="true">🌐</span>ALL COUNTRIES
              </span>
              {!selectedNewsCountry && <span>SELECTED</span>}
            </button>
            {newsCountries
              .filter((country) =>
                country.toLowerCase().includes(countrySearch.trim().toLowerCase()),
              )
              .map((country) => (
                <button
                  key={country}
                  type="button"
                  onClick={() => {
                    setSelectedNewsCountry(country);
                    setCountryPickerOpen(false);
                  }}
                  className={
                    "flex min-h-12 w-full items-center justify-between border-b border-border px-4 text-left font-bold " +
                    (selectedNewsCountry === country
                      ? "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-200"
                      : "")
                  }
                >
                  <span className="flex items-center gap-3">
                    <span aria-hidden="true" className="text-xl">
                      {newsCountryFlag(country)}
                    </span>
                    {country}
                  </span>
                  {selectedNewsCountry === country && <span>SELECTED</span>}
                </button>
              ))}
            {newsCountries.filter((country) =>
              country.toLowerCase().includes(countrySearch.trim().toLowerCase()),
            ).length === 0 && (
              <p className="p-5 text-center text-sm font-semibold">NO COUNTRIES FOUND</p>
            )}
          </div>
        </div>
      )}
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

const sampleArticles = [
  {
    id: "atfun-sample-digital-literacy",
    coverImage:
      "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=85",
    title: "A Beginner's Guide to Digital Literacy",
    original_filename: "sample-digital-literacy.txt",
    storage_path: "",
    cover_image_path: null,
    author_name: "ATFUN Editorial",
    summary:
      "A practical introduction to using digital devices and online services confidently, checking information, and protecting personal accounts and data.",
    created_at: "2026-01-10T09:00:00.000Z",
    demoBody:
      "Digital literacy means having the skills to use digital devices, the internet and online services safely and confidently.\n\nGETTING STARTED\nLearn how to use a phone or computer, connect to the internet, search for reliable information and communicate online. Practise using settings, files, email and common applications.\n\nSTAYING SAFE\nUse strong, unique passwords and enable two-step verification where possible. Never share passwords or one-time codes. Check website addresses before entering personal details, and be cautious with unexpected links and downloads.\n\nTHINK CRITICALLY\nNot everything shared online is true. Check the author, date and original source. Compare important claims with trustworthy sources before sharing them.\n\nDigital skills improve with practice. Start with one useful task, learn it well, and keep exploring safely.",
  },
  {
    id: "atfun-sample-small-business",
    coverImage:
      "https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=800&auto=format&fit=crop&q=85",
    title: "How to Start a Small Business",
    original_filename: "sample-small-business.txt",
    storage_path: "",
    cover_image_path: null,
    author_name: "ATFUN Editorial",
    summary:
      "A step-by-step overview of identifying a customer need, planning costs, testing an idea, building trust and growing a small business responsibly.",
    created_at: "2026-01-11T09:00:00.000Z",
    demoBody:
      "A small business can begin with a simple idea that solves a real problem for people.\n\n1. FIND A NEED\nObserve your community and speak with potential customers. Identify a product or service people need and understand what they currently pay for it.\n\n2. PLAN YOUR COSTS\nList the costs of supplies, transport, equipment and communication. Set a price that covers costs while remaining fair. Keep business money and personal money separate.\n\n3. TEST YOUR IDEA\nStart on a manageable scale. Offer a small batch or trial service, ask customers for feedback and improve what you provide.\n\n4. BUILD TRUST\nBe honest about prices, quality and delivery times. Keep clear records, respond politely and treat customers consistently.\n\n5. REVIEW AND GROW\nTrack sales and expenses regularly. Reinvest carefully and expand only when demand and cash flow can support it.\n\nA clear plan, good service and careful record-keeping help a business grow sustainably.",
  },
  {
    id: "atfun-sample-healthy-living",
    coverImage:
      "https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=800&auto=format&fit=crop&q=85",
    title: "Everyday Habits for Healthy Living",
    original_filename: "sample-healthy-living.txt",
    storage_path: "",
    cover_image_path: null,
    author_name: "ATFUN Editorial",
    summary:
      "Simple everyday practices around balanced food, movement, sleep and emotional wellbeing that can help build sustainable healthy routines.",
    created_at: "2026-01-12T09:00:00.000Z",
    demoBody:
      "Healthy living is built through everyday choices. Small, consistent habits can support wellbeing over time.\n\nEAT A VARIETY OF FOODS\nInclude vegetables, fruits, whole grains, protein foods and safe drinking water. Choose a balanced variety that fits your needs, culture and budget.\n\nKEEP MOVING\nLook for regular opportunities to walk, stretch, dance, play or take part in an activity you enjoy. Increase activity gradually and allow time for rest.\n\nPRIORITISE SLEEP\nA regular sleep routine and a comfortable, quiet sleeping space can help support concentration, mood and energy.\n\nCARE FOR YOUR MIND\nMake time to connect with people you trust, take breaks and enjoy activities that help you relax. Ask for support when stress feels difficult to manage.\n\nHealthy routines are personal. Choose realistic steps and seek qualified health advice when you have specific health concerns.",
  },
  {
    id: "atfun-sample-environment",
    coverImage:
      "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=800&auto=format&fit=crop&q=85",
    title: "Simple Ways to Protect the Environment",
    original_filename: "sample-environment.txt",
    storage_path: "",
    cover_image_path: null,
    author_name: "ATFUN Editorial",
    summary:
      "Practical actions to reduce waste, save water and energy, care for shared spaces and support local environmental efforts.",
    created_at: "2026-01-13T09:00:00.000Z",
    demoBody:
      "Protecting the environment starts with practical actions at home, at school, at work and in the community.\n\nREDUCE WASTE\nBuy only what you need, repair useful items and choose reusable bags, bottles and containers. Separate recyclable materials where local collection is available.\n\nSAVE WATER\nTurn off taps when they are not needed, repair leaks and use water carefully when cleaning or gardening.\n\nUSE ENERGY WISELY\nSwitch off lights and appliances when not in use. Where practical, choose efficient lighting and make use of natural daylight.\n\nCARE FOR SHARED SPACES\nAvoid littering, dispose of waste responsibly and take part in community clean-ups. Protect trees, plants and local habitats.\n\nLEARN AND SHARE\nUnderstand environmental challenges in your area and support practical community solutions. Encourage others through positive example.\n\nNo single action solves every problem, but many people making thoughtful choices can create meaningful change.",
  },
] as const;

function ArticlesCenter() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [articleTab, setArticleTab] = useState<"ALL" | "SAVED" | "MY ARTICLES">("ALL");
  const [hiddenSampleIds, setHiddenSampleIds] = useState<string[]>(() => {
    try {
      const value: unknown = JSON.parse(
        window.localStorage.getItem("atfun_hidden_sample_articles") || "[]",
      );
      return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
    } catch {
      return [];
    }
  });
  const [previewArticle, setPreviewArticle] = useState<(typeof sampleArticles)[number] | null>(
    null,
  );
  const [summaryArticle, setSummaryArticle] = useState<any>(null);
  const [openArticleMenuId, setOpenArticleMenuId] = useState<string | null>(null);
  const [articleMenuPosition, setArticleMenuPosition] = useState({ top: 12, left: 12 });
  const [sampleOverrides, setSampleOverrides] = useState<
    Record<string, { title?: string; author_name?: string | null; summary?: string | null }>
  >(() => {
    try {
      const parsed: unknown = JSON.parse(
        window.localStorage.getItem("atfun_sample_article_edits") || "{}",
      );
      return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? (parsed as Record<
            string,
            { title?: string; author_name?: string | null; summary?: string | null }
          >)
        : {};
    } catch {
      return {};
    }
  });
  const [savedArticleIds, setSavedArticleIds] = useState<string[]>(() => {
    try {
      const saved: unknown = JSON.parse(
        window.localStorage.getItem("atfun_saved_articles") || "[]",
      );
      return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === "string") : [];
    } catch {
      return [];
    }
  });
  const [uploadOpen, setUploadOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<(typeof myArticles)[number] | null>(null);
  const [articleTitle, setArticleTitle] = useState("");
  const [articleFile, setArticleFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [authorName, setAuthorName] = useState("");
  const [articleSummary, setArticleSummary] = useState("");
  const [articlePrice, setArticlePrice] = useState("");
  const [articleCurrency, setArticleCurrency] = useState("USD");
  const [currencyPickerOpen, setCurrencyPickerOpen] = useState(false);
  const [currencySearch, setCurrencySearch] = useState("");
  const [uploading, setUploading] = useState(false);
  const [myArticles, setMyArticles] = useState<
    Array<{
      id: string;
      title: string;
      original_filename: string;
      storage_path: string;
      cover_image_path: string | null;
      author_name: string | null;
      summary: string | null;
      price_amount: number | null;
      price_currency: string | null;
      created_at: string;
    }>
  >([]);
  const [loadingArticles, setLoadingArticles] = useState(true);
  const [downloadUrls, setDownloadUrls] = useState<Record<string, string>>({});
  const [coverUrls, setCoverUrls] = useState<Record<string, string>>({});

  async function loadArticles() {
    setLoadingArticles(true);
    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) {
        setMyArticles([]);
        return;
      }
      const { data, error } = await (supabase as any)
        .from("articles")
        .select(
          "id,title,original_filename,storage_path,cover_image_path,author_name,summary,price_amount,price_currency,created_at",
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      const rows = data ?? [];
      setMyArticles(rows);
      const urls: Record<string, string> = {};
      const covers: Record<string, string> = {};
      for (const row of rows) {
        const { data: signed, error: signError } = await supabase.storage
          .from("media")
          .createSignedUrl(row.storage_path, 3600);
        if (!signError && signed?.signedUrl) urls[row.id] = signed.signedUrl;
        if (row.cover_image_path) {
          const { data: cover, error: coverError } = await supabase.storage
            .from("media")
            .createSignedUrl(row.cover_image_path, 3600);
          if (!coverError && cover?.signedUrl) covers[row.id] = cover.signedUrl;
        }
      }
      setDownloadUrls(urls);
      setCoverUrls(covers);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not load uploaded articles.");
    } finally {
      setLoadingArticles(false);
    }
  }

  useEffect(() => {
    void loadArticles();
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem("atfun_hidden_sample_articles", JSON.stringify(hiddenSampleIds));
    } catch {
      toast.error("Sample article changes could not be stored on this device.");
    }
  }, [hiddenSampleIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem("atfun_saved_articles", JSON.stringify(savedArticleIds));
    } catch {
      toast.error("Saved articles could not be stored on this device.");
    }
  }, [savedArticleIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem("atfun_sample_article_edits", JSON.stringify(sampleOverrides));
    } catch {
      toast.error("Sample article edits could not be stored on this device.");
    }
  }, [sampleOverrides]);

  function deleteSampleArticle(id: string) {
    const sample = sampleArticles.find((article) => article.id === id);
    if (!sample || !window.confirm(`Remove the sample article “${sample.title}” from this device?`))
      return;
    setHiddenSampleIds((current) => [...current, id]);
    setSavedArticleIds((current) => current.filter((savedId) => savedId !== id));
    if (previewArticle?.id === id) setPreviewArticle(null);
    toast.success("Sample article removed.");
  }

  function toggleSavedArticle(id: string) {
    const alreadySaved = savedArticleIds.includes(id);
    setSavedArticleIds((current) =>
      current.includes(id) ? current.filter((savedId) => savedId !== id) : [...current, id],
    );
    toast.success(alreadySaved ? "REMOVED FROM SAVED" : "SAVED");
  }

  function openArticleEditor(article: (typeof myArticles)[number]) {
    setEditingArticle(article);
    setArticleTitle(article.title);
    setAuthorName(article.author_name ?? "");
    setArticleSummary(article.summary ?? "");
    setArticlePrice(article.price_amount == null ? "" : String(article.price_amount));
    setArticleCurrency(article.price_currency ?? "USD");
    setArticleFile(null);
    setCoverFile(null);
    setUploadOpen(true);
  }

  async function deleteArticle(article: (typeof myArticles)[number]) {
    if (
      !window.confirm(
        `Delete “${article.title}” from your uploaded articles? This cannot be undone.`,
      )
    )
      return;
    try {
      const { error } = await (supabase as any).from("articles").delete().eq("id", article.id);
      if (error) throw error;
      const paths = [article.storage_path, article.cover_image_path].filter(
        (path): path is string => Boolean(path),
      );
      if (paths.length) {
        const { error: storageError } = await supabase.storage.from("media").remove(paths);
        if (storageError) toast.error("Article deleted, but a stored file could not be removed.");
      }
      toast.success("Article deleted.");
      await loadArticles();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete this article.");
    }
  }

  async function submitArticle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!articleTitle.trim() || (!articleFile && !editingArticle)) {
      toast.error("Enter an article title and choose a document.");
      return;
    }
    const parsedPrice = articlePrice.trim() ? Number(articlePrice) : null;
    if (
      parsedPrice !== null &&
      (!Number.isFinite(parsedPrice) || parsedPrice <= 0 || parsedPrice > 999999)
    ) {
      toast.error("Enter a valid article price, or leave it blank to make the article free.");
      return;
    }
    if (coverFile && !coverFile.type.startsWith("image/")) {
      toast.error("Choose an image for the cover.");
      return;
    }
    if (articleFile && articleFile.size > 50 * 1024 * 1024) {
      toast.error("Documents must be 50 MB or smaller.");
      return;
    }
    setUploading(true);
    let uploadedPath: string | null = null;
    let coverPath: string | null = null;
    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) throw new Error("Sign in before managing articles.");

      if (articleFile) {
        const safeName = articleFile.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100) || "article";
        uploadedPath = `${user.id}/articles/${crypto.randomUUID()}-${safeName}`;
        const { error } = await supabase.storage.from("media").upload(uploadedPath, articleFile, {
          contentType: articleFile.type || "application/octet-stream",
          upsert: false,
        });
        if (error) throw error;
      }
      if (coverFile) {
        const coverName = coverFile.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80) || "cover";
        coverPath = `${user.id}/article-covers/${crypto.randomUUID()}-${coverName}`;
        const { error } = await supabase.storage.from("media").upload(coverPath, coverFile, {
          contentType: coverFile.type,
          upsert: false,
        });
        if (error) throw error;
      }

      if (editingArticle) {
        const changes = {
          title: articleTitle.trim(),
          author_name: authorName.trim() || null,
          summary: articleSummary.trim() || null,
          price_amount: parsedPrice,
          price_currency: parsedPrice === null ? null : articleCurrency,
          ...(uploadedPath && articleFile
            ? {
                storage_path: uploadedPath,
                original_filename: articleFile.name,
                content_type: articleFile.type || "application/octet-stream",
                file_size: articleFile.size,
              }
            : {}),
          ...(coverPath ? { cover_image_path: coverPath } : {}),
        };
        const { error } = await supabase
          .from("articles")
          .update(changes)
          .eq("id", editingArticle.id);
        if (error) throw error;
        const obsoletePaths = [
          ...(uploadedPath ? [editingArticle.storage_path] : []),
          ...(coverPath && editingArticle.cover_image_path
            ? [editingArticle.cover_image_path]
            : []),
        ];
        if (obsoletePaths.length) await supabase.storage.from("media").remove(obsoletePaths);
        toast.success("Article updated.");
      } else {
        const { error } = await (supabase as any).from("articles").insert({
          user_id: user.id,
          title: articleTitle.trim(),
          original_filename: articleFile!.name,
          storage_path: uploadedPath!,
          content_type: articleFile!.type || "application/octet-stream",
          file_size: articleFile!.size,
          author_name: authorName.trim() || null,
          summary: articleSummary.trim() || null,
          price_amount: parsedPrice,
          price_currency: parsedPrice === null ? null : articleCurrency,
          cover_image_path: coverPath,
        });
        if (error) throw error;
        toast.success("Article uploaded and added to your Articles list.");
      }
      setArticleTitle("");
      setArticleFile(null);
      setCoverFile(null);
      setAuthorName("");
      setArticleSummary("");
      setArticlePrice("");
      setArticleCurrency("USD");
      setEditingArticle(null);
      setUploadOpen(false);
      await loadArticles();
    } catch (error) {
      if (uploadedPath) await supabase.storage.from("media").remove([uploadedPath]);
      if (coverPath) await supabase.storage.from("media").remove([coverPath]);
      toast.error(error instanceof Error ? error.message : "Could not save this article.");
    } finally {
      setUploading(false);
    }
  }

  const availableSamples = sampleArticles
    .filter((article) => !hiddenSampleIds.includes(article.id))
    .map((article) => ({ ...article, ...sampleOverrides[article.id] }));
  const articleList =
    articleTab === "MY ARTICLES" ? myArticles : [...availableSamples, ...myArticles];
  const filteredArticles = articleList.filter(
    (a) =>
      (articleTab !== "SAVED" || savedArticleIds.includes(a.id)) &&
      `${a.title} ${a.original_filename}`.toLowerCase().includes(search.trim().toLowerCase()),
  );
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
            onChange={(e) => setSearch(e.target.value)}
            placeholder="SEARCH"
            aria-label="Search uploaded articles"
            className="h-11 w-full rounded-xl border-2 border-slate-500 bg-white py-2 pl-3 pr-11 text-sm font-bold uppercase tracking-wide text-slate-950 outline-none placeholder:text-slate-700 focus-visible:ring-2 focus-visible:ring-blue-600 dark:border-slate-400"
          />
          <Search
            className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-900"
            strokeWidth={3}
          />
        </div>
      </div>
      <nav
        aria-label="Article sections"
        className="sticky top-[calc(112px+env(safe-area-inset-top))] z-[850] flex w-full items-center border-b border-slate-300 bg-white dark:border-slate-700 dark:bg-black"
      >
        {(["ALL", "SAVED", "MY ARTICLES"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setArticleTab(tab)}
            aria-pressed={articleTab === tab}
            className={`min-h-12 flex-1 border-b-[3px] px-2 text-center text-xs font-black tracking-wide ${articleTab === tab ? "border-blue-700 text-blue-700" : "border-transparent text-slate-700 dark:text-slate-200"}`}
          >
            {tab}
          </button>
        ))}
      </nav>
      <main className="w-full pb-5">
        {loadingArticles ? (
          <p className="py-6 text-center text-sm font-semibold">Loading articles…</p>
        ) : filteredArticles.length ? (
          <div className="grid w-full grid-cols-2 gap-0">
            {filteredArticles.map((article) => (
              <article
                key={article.id}
                className="relative flex min-w-0 flex-col items-center gap-2 border border-slate-300 bg-white px-1.5 py-3 text-center text-black dark:border-slate-600 dark:bg-slate-950 dark:text-white"
              >
                {"demoBody" in article ? (
                  <img
                    src={article.coverImage}
                    alt={`${article.title} cover`}
                    loading="lazy"
                    className="aspect-[2/3] w-full object-cover"
                  />
                ) : coverUrls[article.id] ? (
                  <img
                    src={coverUrls[article.id]}
                    alt={`${article.title} cover`}
                    className="aspect-[2/3] w-full object-cover"
                  />
                ) : (
                  <span className="grid aspect-[2/3] w-full place-items-center bg-slate-100 text-blue-700 dark:bg-slate-800 dark:text-blue-300">
                    <FileText className="h-10 w-10" strokeWidth={2.8} />
                  </span>
                )}
                <span className="w-full min-w-0 px-1">
                  <span className="block break-words text-sm font-black leading-tight text-red-600 dark:text-red-400">
                    {article.title}
                  </span>
                  <span className="mt-1 block text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                    {new Date(article.created_at).toLocaleString()}
                  </span>
                  {"demoBody" in article && (
                    <span className="mt-1 block text-[10px] font-black uppercase text-blue-700 dark:text-blue-300">
                      Preview sample
                    </span>
                  )}
                  {article.author_name && (
                    <span className="mt-1 block break-words text-[10px] font-bold text-blue-700 dark:text-blue-300">
                      By {article.author_name}
                    </span>
                  )}
                  {"demoBody" in article ? null : article.price_amount != null ? (
                    <span className="mt-1 block text-xs font-black text-green-700 dark:text-green-400">
                      {article.price_currency}{" "}
                      {Number(article.price_amount).toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                  ) : (
                    <span className="mt-1 block text-[10px] font-black uppercase text-green-700 dark:text-green-400">
                      FREE
                    </span>
                  )}
                </span>
                <div className="relative flex w-full items-center justify-end px-1">
                  <button
                    type="button"
                    onClick={(event) => {
                      if (openArticleMenuId === article.id) {
                        setOpenArticleMenuId(null);
                        return;
                      }
                      const rect = event.currentTarget.getBoundingClientRect();
                      const menuWidth = Math.min(208, window.innerWidth - 24);
                      const menuHeight = 236;
                      setArticleMenuPosition({
                        left: Math.max(
                          12,
                          Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 12),
                        ),
                        top: Math.max(
                          12,
                          Math.min(rect.bottom + 6, window.innerHeight - menuHeight - 12),
                        ),
                      });
                      setOpenArticleMenuId(article.id);
                    }}
                    aria-label={`More options for ${article.title}`}
                    aria-expanded={openArticleMenuId === article.id}
                    className="grid size-9 place-items-center rounded-full bg-slate-100 text-slate-950 dark:bg-slate-800 dark:text-white"
                  >
                    <EllipsisVertical className="h-6 w-6" strokeWidth={3} />
                  </button>
                  {openArticleMenuId === article.id &&
                    createPortal(
                      <>
                        <button
                          type="button"
                          aria-label="Close article options"
                          onClick={() => setOpenArticleMenuId(null)}
                          className="fixed inset-0 z-[2000] cursor-default bg-transparent"
                        />
                        <div
                          className="fixed inset-0 z-[2001] flex h-[100dvh] w-full flex-col overflow-y-auto bg-white text-left text-black dark:bg-slate-950 dark:text-white"
                          role="menu"
                          aria-label={`Options for ${article.title}`}
                        >
                          <div className="flex min-h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-slate-50 px-4 pt-[env(safe-area-inset-top)] dark:border-slate-700 dark:bg-slate-900">
                            <span className="text-xs font-black tracking-wide">
                              ARTICLE OPTIONS
                            </span>
                            <button
                              type="button"
                              aria-label="Close article options"
                              onClick={() => setOpenArticleMenuId(null)}
                              className="grid size-8 place-items-center rounded-full text-black hover:bg-slate-200 dark:text-white dark:hover:bg-slate-700"
                            >
                              <X className="h-5 w-5" strokeWidth={3.2} />
                            </button>
                          </div>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              toggleSavedArticle(article.id);
                              setOpenArticleMenuId(null);
                            }}
                            className="block min-h-16 w-full shrink-0 border-b border-slate-200 px-5 text-left text-base font-black hover:bg-blue-50 dark:border-slate-700 dark:hover:bg-slate-800"
                          >
                            {savedArticleIds.includes(article.id)
                              ? "REMOVE FROM SAVED"
                              : "SAVE ARTICLE"}
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setSummaryArticle(article);
                              setOpenArticleMenuId(null);
                            }}
                            className="block min-h-16 w-full shrink-0 border-b border-slate-200 px-5 text-left text-base font-black hover:bg-blue-50 dark:border-slate-700 dark:hover:bg-slate-800"
                          >
                            ARTICLE SUMMARY
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenArticleMenuId(null);
                              if ("demoBody" in article) {
                                const title = window.prompt("EDIT ARTICLE TITLE", article.title);
                                if (title === null) return;
                                const author = window.prompt(
                                  "EDIT AUTHOR NAME",
                                  article.author_name ?? "",
                                );
                                if (author === null) return;
                                const summary = window.prompt(
                                  "EDIT ARTICLE SUMMARY",
                                  article.summary ?? "",
                                );
                                if (summary === null) return;
                                setSampleOverrides((current) => ({
                                  ...current,
                                  [article.id]: {
                                    title: title.trim() || article.title,
                                    author_name: author.trim() || null,
                                    summary: summary.trim() || null,
                                  },
                                }));
                                toast.success("Sample article updated.");
                              } else {
                                openArticleEditor(article);
                              }
                            }}
                            className="block min-h-12 w-full border-t border-slate-200 px-3 text-left text-sm font-black hover:bg-blue-50 dark:border-slate-700 dark:hover:bg-slate-800"
                          >
                            EDIT ARTICLE
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setOpenArticleMenuId(null);
                              if ("demoBody" in article) {
                                deleteSampleArticle(article.id);
                              } else {
                                void deleteArticle(article);
                              }
                            }}
                            className="block min-h-16 w-full shrink-0 border-b border-slate-200 px-5 text-left text-base font-black text-red-600 hover:bg-red-50 dark:border-slate-700 dark:hover:bg-slate-800"
                          >
                            DELETE ARTICLE
                          </button>
                        </div>
                      </>,
                      document.body,
                    )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="mx-3 rounded-xl border border-dashed border-slate-400 px-4 py-8 text-center text-sm font-semibold text-slate-600 dark:text-slate-300">
            {articleTab === "SAVED"
              ? "You have not saved any articles yet. Tap the bookmark icon on an article to save it."
              : search
                ? "No matching uploaded articles."
                : "No articles uploaded yet. Tap + to add your first book or article."}
          </p>
        )}
      </main>
      <nav
        aria-label="Articles navigation"
        className="fixed inset-x-0 bottom-0 z-[1050] flex h-[calc(64px+env(safe-area-inset-bottom))] items-center justify-end border-t border-slate-300 bg-white px-4 pb-[env(safe-area-inset-bottom)] dark:border-slate-700 dark:bg-black"
      >
        <button
          type="button"
          onClick={() => {
            setEditingArticle(null);
            setArticleTitle("");
            setArticleFile(null);
            setCoverFile(null);
            setAuthorName("");
            setArticleSummary("");
            setArticlePrice("");
            setArticleCurrency("USD");
            setUploadOpen(true);
          }}
          aria-label="Upload an article"
          className="grid size-12 place-items-center rounded-md bg-blue-700 text-white shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-300"
        >
          <span className="text-3xl font-black leading-none">+</span>
        </button>
      </nav>
      {previewArticle && (
        <div className="fixed inset-0 z-[1250] flex items-end justify-center bg-black/70 p-3 sm:items-center">
          <article className="max-h-[88dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-300 bg-white p-5 text-black shadow-2xl dark:border-slate-700 dark:bg-slate-950 dark:text-white">
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-black uppercase tracking-wide text-blue-700">
                  {"demoBody" in previewArticle ? "ATFUN sample article" : "ARTICLE PREVIEW"}
                </p>
                <h2 className="mt-1 text-xl font-black">{previewArticle.title}</h2>
                <p className="mt-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  By {previewArticle.author_name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewArticle(null)}
                aria-label="Close article preview"
                className="grid size-10 shrink-0 place-items-center rounded-full bg-slate-100 dark:bg-slate-800"
              >
                <X className="h-6 w-6" strokeWidth={3} />
              </button>
            </div>
            <div className="mb-4 rounded-xl bg-blue-50 p-3 text-sm leading-6 text-slate-900 dark:bg-slate-900 dark:text-white">
              <p className="mb-1 text-xs font-black uppercase tracking-wide text-blue-700 dark:text-blue-300">
                ARTICLE SUMMARY
              </p>
              {previewArticle.summary || "The uploader has not added an article summary."}
            </div>
            <div className="whitespace-pre-wrap text-sm font-medium leading-7">
              {previewArticle.demoBody}
            </div>
            {"demoBody" in previewArticle && (
              <button
                type="button"
                onClick={() => deleteSampleArticle(previewArticle.id)}
                className="mt-5 min-h-11 w-full rounded-xl bg-red-600 px-4 font-black text-white"
              >
                DELETE THIS SAMPLE ARTICLE
              </button>
            )}
          </article>
        </div>
      )}
      {summaryArticle && (
        <div className="fixed inset-0 z-[1180] flex items-end justify-center bg-black/70 p-3 sm:items-center">
          <section className="w-full max-w-lg space-y-4 rounded-2xl border border-slate-300 bg-white p-5 text-black shadow-2xl dark:border-slate-700 dark:bg-slate-950 dark:text-white">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-black uppercase tracking-wide text-blue-700">
                  ARTICLE SUMMARY
                </p>
                <h2 className="mt-1 text-xl font-black">{summaryArticle.title}</h2>
                {summaryArticle.author_name && (
                  <p className="mt-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    By {summaryArticle.author_name}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSummaryArticle(null)}
                aria-label="Close article summary"
                className="grid size-9 shrink-0 place-items-center rounded-full bg-slate-100 dark:bg-slate-800"
              >
                <X className="h-6 w-6" strokeWidth={3} />
              </button>
            </div>
            <p className="whitespace-pre-wrap text-sm font-medium leading-7">
              {summaryArticle.summary ||
                ("demoBody" in summaryArticle
                  ? "A sample article summary is not available."
                  : "The uploader has not added a summary for this article.")}
            </p>
            {"demoBody" in summaryArticle ? (
              <button
                type="button"
                onClick={() => {
                  setPreviewArticle(summaryArticle);
                  setSummaryArticle(null);
                }}
                className="min-h-11 w-full rounded-xl bg-blue-700 px-4 font-black text-white"
              >
                READ FULL ARTICLE
              </button>
            ) : downloadUrls[summaryArticle.id] ? (
              <a
                href={downloadUrls[summaryArticle.id]}
                target="_blank"
                rel="noreferrer"
                onClick={() => setSummaryArticle(null)}
                className="flex min-h-11 w-full items-center justify-center rounded-xl bg-blue-700 px-4 font-black text-white"
              >
                OPEN FULL ARTICLE
              </a>
            ) : (
              <p className="text-xs font-semibold text-slate-500">
                The full document is still being prepared.
              </p>
            )}
          </section>
        </div>
      )}
      {uploadOpen && (
        <div className="fixed inset-0 z-[1200] flex h-[100dvh] w-full justify-center overflow-y-auto bg-white text-black dark:bg-black dark:text-white">
          <form
            onSubmit={submitArticle}
            className="flex min-h-full w-full max-w-none flex-col gap-4 overflow-y-auto bg-white px-4 pb-[calc(24px+env(safe-area-inset-bottom))] pt-0 text-black dark:bg-black dark:text-white"
          >
            <div className="sticky top-0 z-10 -mx-4 flex min-h-14 items-center gap-3 border-b border-blue-800 bg-blue-700 px-3 py-2 text-white">
              <button
                type="button"
                onClick={() => {
                  setUploadOpen(false);
                  setEditingArticle(null);
                  setArticleTitle("");
                  setArticleFile(null);
                  setCoverFile(null);
                  setAuthorName("");
                  setArticleSummary("");
                  setArticlePrice("");
                  setArticleCurrency("USD");
                }}
                aria-label="Back from article upload"
                className="grid size-10 shrink-0 place-items-center rounded-full text-white"
              >
                <ArrowLeft className="h-7 w-7 text-white" strokeWidth={3.2} />
              </button>
              <h2 className="text-base font-semibold tracking-normal text-white">
                {editingArticle ? "EDIT ARTICLE" : "UPLOAD ARTICLE"}
              </h2>
            </div>
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Share a book or document you have written. Accepted formats: PDF, DOC, DOCX, EPUB and
              TXT.
            </p>
            <label className="block space-y-1 text-sm font-bold">
              ARTICLE / BOOK TITLE
              <input
                value={articleTitle}
                onChange={(e) => setArticleTitle(e.target.value)}
                required
                maxLength={160}
                placeholder="Enter the title"
                className="h-11 w-full rounded-lg border-2 border-slate-400 bg-white px-3 text-black dark:bg-black dark:text-white"
              />
            </label>
            <label className="block space-y-1 text-sm font-bold">
              AUTHOR NAME (OPTIONAL)
              <input
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                maxLength={120}
                placeholder="Enter author name"
                className="h-11 w-full rounded-lg border-2 border-slate-400 bg-white px-3 text-black dark:bg-black dark:text-white"
              />
            </label>
            <label className="block space-y-1 text-sm font-bold">
              ARTICLE SUMMARY (OPTIONAL)
              <textarea
                value={articleSummary}
                onChange={(e) => setArticleSummary(e.target.value)}
                maxLength={1200}
                rows={4}
                placeholder="Write a short summary readers can preview before opening the full article."
                className="w-full rounded-lg border-2 border-slate-400 bg-white px-3 py-2 text-black dark:bg-black dark:text-white"
              />
            </label>
            <div className="space-y-2 rounded-xl border-2 border-blue-200 p-3 dark:border-blue-900">
              <p className="text-sm font-black">ARTICLE PRICE</p>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Leave the price blank to publish for free. Set one price and currency. ATFUN will
                display converted local-currency prices when international currency conversion is
                enabled.
              </p>
              <input
                type="number"
                min="0.01"
                max="999999"
                step="0.01"
                value={articlePrice}
                onChange={(e) => setArticlePrice(e.target.value)}
                placeholder="Price (blank means FREE)"
                aria-label="Article price"
                className="h-11 w-full rounded-lg border-2 border-slate-400 bg-white px-3 text-black dark:bg-black dark:text-white"
              />
              <button
                type="button"
                onClick={() => {
                  setCurrencySearch("");
                  setCurrencyPickerOpen(true);
                }}
                aria-label="Choose article currency"
                className="flex h-12 w-full items-center justify-between rounded-lg border-2 border-slate-400 bg-white px-3 text-left font-black text-black dark:bg-black dark:text-white"
              >
                <span>{articleCurrency}</span>
                <span className="text-sm text-blue-700">CHOOSE CURRENCY</span>
              </button>
            </div>
            <label className="block space-y-2 text-sm font-bold">
              ARTICLE COVER IMAGE (OPTIONAL)
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)}
                className="block w-full text-sm font-semibold file:mr-3 file:rounded-lg file:border-0 file:bg-blue-700 file:px-4 file:py-2 file:font-bold file:text-white"
              />
            </label>
            {coverFile && (
              <p className="break-all text-xs text-slate-600 dark:text-slate-300">
                Cover: {coverFile.name}
              </p>
            )}
            <label className="block space-y-2 text-sm font-bold">
              CHOOSE DOCUMENT
              <input
                type="file"
                accept=".pdf,.doc,.docx,.epub,.txt,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
                required={!editingArticle}
                onChange={(e) => setArticleFile(e.target.files?.[0] ?? null)}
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
              disabled={uploading || (!articleFile && !editingArticle) || !articleTitle.trim()}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 font-black text-white disabled:opacity-50"
            >
              <Upload className="h-5 w-5" strokeWidth={3} />
              {uploading ? "SAVING…" : editingArticle ? "SAVE CHANGES" : "UPLOAD ARTICLE"}
            </button>
          </form>
        </div>
      )}
      {currencyPickerOpen && (
        <div className="fixed inset-0 z-[1300] flex h-[100dvh] w-full flex-col bg-white text-black dark:bg-black dark:text-white">
          <header className="flex min-h-14 shrink-0 items-center gap-3 border-b border-slate-300 px-3 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setCurrencyPickerOpen(false)}
              aria-label="Back to article upload"
              className="grid size-10 shrink-0 place-items-center rounded-full"
            >
              <ArrowLeft className="h-7 w-7" strokeWidth={3.2} />
            </button>
            <h2 className="text-lg font-black">SELECT CURRENCY</h2>
          </header>
          <div className="border-b border-slate-300 p-3 dark:border-slate-700">
            <input
              type="search"
              autoFocus
              value={currencySearch}
              onChange={(event) => setCurrencySearch(event.target.value)}
              placeholder="SEARCH CURRENCIES"
              aria-label="Search currencies"
              className="h-12 w-full rounded-xl border-2 border-slate-500 bg-white px-3 font-bold text-black outline-none focus-visible:ring-2 focus-visible:ring-blue-600 dark:bg-black dark:text-white"
            />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {[
              "AED",
              "AUD",
              "BDT",
              "BRL",
              "CAD",
              "CHF",
              "CNY",
              "EGP",
              "ETB",
              "EUR",
              "GBP",
              "GHS",
              "HKD",
              "INR",
              "JPY",
              "KES",
              "MAD",
              "MXN",
              "NGN",
              "NZD",
              "PKR",
              "RWF",
              "SAR",
              "SGD",
              "TZS",
              "UGX",
              "USD",
              "XAF",
              "XOF",
              "ZAR",
            ]
              .filter((code) => code.toLowerCase().includes(currencySearch.trim().toLowerCase()))
              .sort((a, b) => a.localeCompare(b))
              .map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => {
                    setArticleCurrency(code);
                    setCurrencyPickerOpen(false);
                  }}
                  className={`flex min-h-12 w-full items-center justify-between border-b border-slate-200 px-4 text-left font-bold dark:border-slate-800 ${articleCurrency === code ? "bg-blue-50 text-blue-700 dark:bg-slate-900 dark:text-blue-300" : ""}`}
                >
                  {code}
                  {articleCurrency === code && <span>SELECTED</span>}
                </button>
              ))}
            {![
              "AED",
              "AUD",
              "BDT",
              "BRL",
              "CAD",
              "CHF",
              "CNY",
              "EGP",
              "ETB",
              "EUR",
              "GBP",
              "GHS",
              "HKD",
              "INR",
              "JPY",
              "KES",
              "MAD",
              "MXN",
              "NGN",
              "NZD",
              "PKR",
              "RWF",
              "SAR",
              "SGD",
              "TZS",
              "UGX",
              "USD",
              "XAF",
              "XOF",
              "ZAR",
            ].some((code) => code.toLowerCase().includes(currencySearch.trim().toLowerCase())) && (
              <p className="p-5 text-center text-sm font-semibold">NO CURRENCIES FOUND</p>
            )}
          </div>
        </div>
      )}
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

const supportFaqs: Array<{ question: string; answer: string }> = [
  {
    question: "How do I secure my ATFUN account?",
    answer:
      "Use a unique password, keep your recovery details private, and never share verification codes.",
  },
  {
    question: "How can I report harmful content?",
    answer: "Use the report option on the relevant post, comment, profile, or message.",
  },
  {
    question: "Can I update my profile details?",
    answer: "Open your profile and choose Edit Profile to update your public information.",
  },
];

function FeatureCenterPlaceholder({ title, description }: { title: string; description: string }) {
  return (
    <section className="mx-auto w-full max-w-xl space-y-4 p-4">
      <Link
        to="/feed"
        className="inline-flex min-h-10 items-center font-semibold text-primary underline"
      >
        ← Back to ATFUN
      </Link>
      <div className="space-y-3 rounded-xl border-2 border-ink bg-card p-5">
        <h1 className="text-2xl font-extrabold">{title}</h1>
        <p className="text-sm leading-6 text-muted-foreground">{description}</p>
        <p className="rounded-lg border border-border bg-muted/40 p-3 text-sm font-semibold">
          This workspace is being connected to its live ATFUN services.
        </p>
      </div>
    </section>
  );
}

function AdvertisingCenter() {
  return (
    <FeatureCenterPlaceholder
      title="Advertising Center"
      description="Manage advertising campaigns, placements, and campaign performance."
    />
  );
}

function OfficeCenter() {
  return (
    <FeatureCenterPlaceholder
      title="ATFUN Office"
      description="Access productivity tools and workspace services."
    />
  );
}

function LanguageTranslationCenter() {
  return (
    <FeatureCenterPlaceholder
      title="Language & Translation"
      description="Explore language tools and translation services."
    />
  );
}

function RadioCenter() {
  return (
    <FeatureCenterPlaceholder
      title="ATFUN Radio"
      description="Listen to and manage ATFUN radio programming."
    />
  );
}

function LiveTVCenter() {
  return (
    <FeatureCenterPlaceholder
      title="ATFUN Live TV"
      description="Explore live television channels and programming."
    />
  );
}

function OfflineCenter() {
  return (
    <FeatureCenterPlaceholder
      title="Offline Center"
      description="Manage content saved for offline access."
    />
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
  if (feature === "events") return <EventsCenter />;
  if (feature === "support") return <SupportCenter />;
  if (feature === "language") return <LanguageTranslationCenter />;
  if (feature === "radio") return <RadioCenter />;
  if (feature === "tv") return <LiveTVCenter />;
  if (feature === "music") return <MusicWorkspace />;
  if (feature === "news") return <NewsUpdatesCenter />;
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
