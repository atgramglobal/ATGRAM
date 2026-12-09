import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/menu/$feature")({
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
  education: {
    title: "ATFUN EDUCATION",
    description: "Learning resources, education services and study tools.",
  },
  office: { title: "ATFUN OFFICE", description: "Productivity tools and document workspaces." },
  shopping: {
    title: "ATFUN SHOPPING",
    description: "Shopping, products, sellers and marketplace services.",
  },
  bible: { title: "BIBLE", description: "Bible reading and scripture study." },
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
  offline: {
    title: "ATFUN Offline Center",
    description:
      "Understand which ATFUN features need an internet connection and how to prepare for offline use.",
  },
};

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

  if (feature === "advertise") return <AdvertisingCenter />;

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
