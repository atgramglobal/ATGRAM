import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Bot,
  CalendarDays,
  CheckCircle2,
  Globe2,
  ImagePlus,
  Mic,
  MicOff,
  Rocket,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useMe } from "@/lib/atfun";
import { isFounderProfile } from "@/lib/founder-access";

export const Route = createFileRoute("/_authenticated/founder-command-center")({
  component: FounderCommandCenter,
});

type SpeechRecognitionResultLike = {
  0?: { transcript?: string };
  isFinal?: boolean;
};
type SpeechRecognitionEventLike = {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
};
type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function FounderCommandCenter() {
  const { data: me, isLoading } = useMe();
  const isFounderAccount = isFounderProfile(me?.id);

  const [activeTool, setActiveTool] = useState<string | null>(null);
  const [command, setCommand] = useState("");
  const [commandPrepared, setCommandPrepared] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const [occasionCountry, setOccasionCountry] = useState("Kenya");
  const [occasionType, setOccasionType] = useState("National and international occasions");
  const [occasionEnabled, setOccasionEnabled] = useState(true);
  const [occasionPreview, setOccasionPreview] = useState(false);
  const [backgroundPrompt, setBackgroundPrompt] = useState("");
  const [backgroundFile, setBackgroundFile] = useState<File | null>(null);
  const [backgroundUrl, setBackgroundUrl] = useState("");
  const [backgroundStart, setBackgroundStart] = useState("");
  const [backgroundEnd, setBackgroundEnd] = useState("");
  const [backgroundScheduled, setBackgroundScheduled] = useState(false);
  const [copiedProfileId, setCopiedProfileId] = useState(false);
  const [toolNotice, setToolNotice] = useState("");
  const [savedBackgroundPreview, setSavedBackgroundPreview] = useState("");
  const [savedOccasionSettings, setSavedOccasionSettings] = useState(false);
  const founderStorageKey = me?.id ? `atfun_founder_workspace_v1_${me.id}` : "";

  useEffect(() => {
    if (!founderStorageKey) return;
    try {
      const raw = window.localStorage.getItem(founderStorageKey);
      if (!raw) return;
      const saved = JSON.parse(raw) as Record<string, unknown>;
      if (typeof saved["command"] === "string") setCommand(saved["command"]);
      if (typeof saved["occasionCountry"] === "string")
        setOccasionCountry(saved["occasionCountry"]);
      if (typeof saved["occasionType"] === "string") setOccasionType(saved["occasionType"]);
      if (typeof saved["occasionEnabled"] === "boolean")
        setOccasionEnabled(saved["occasionEnabled"]);
      if (typeof saved["backgroundPrompt"] === "string")
        setBackgroundPrompt(saved["backgroundPrompt"]);
      if (typeof saved["backgroundStart"] === "string")
        setBackgroundStart(saved["backgroundStart"]);
      if (typeof saved["backgroundEnd"] === "string") setBackgroundEnd(saved["backgroundEnd"]);
      if (typeof saved["backgroundDataUrl"] === "string")
        setSavedBackgroundPreview(saved["backgroundDataUrl"]);
      if (saved["backgroundScheduled"] === true) setBackgroundScheduled(true);
      setSavedOccasionSettings(true);
    } catch {
      setToolNotice("Saved workspace settings could not be read. You can still save new settings.");
    }
  }, [founderStorageKey]);

  const saveWorkspaceData = (patch: Record<string, unknown>) => {
    if (!founderStorageKey) {
      setToolNotice("Your account profile ID is unavailable, so settings cannot be saved.");
      return false;
    }
    try {
      const current = JSON.parse(window.localStorage.getItem(founderStorageKey) || "{}") as Record<
        string,
        unknown
      >;
      window.localStorage.setItem(
        founderStorageKey,
        JSON.stringify({ ...current, ...patch, updatedAt: new Date().toISOString() }),
      );
      setToolNotice("Saved on this device for this founder account.");
      return true;
    } catch {
      setToolNotice("Could not save on this device. Browser storage may be full.");
      return false;
    }
  };

  useEffect(() => {
    if (!backgroundFile) {
      setBackgroundUrl("");
      return;
    }
    const url = URL.createObjectURL(backgroundFile);
    setBackgroundUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [backgroundFile]);

  const startDictation = () => {
    const speechWindow = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Recognition) {
      setCommand("Voice dictation is not supported by this browser. Please type your command.");
      setCommandPrepared(false);
      return;
    }
    const recognition = new Recognition();
    recognition.lang = navigator.language || "en-US";
    recognition.interimResults = false;
    recognitionRef.current = recognition;
    recognition.onresult = (event) => {
      let transcript = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        transcript += event.results[i]?.[0]?.transcript ?? "";
      }
      if (transcript) {
        setCommand((current) =>
          current.trim() ? `${current.trim()} ${transcript.trim()}` : transcript.trim(),
        );
        setCommandPrepared(false);
      }
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    setIsListening(true);
    recognition.start();
  };

  if (isLoading) return <div className="min-h-[60vh] bg-background" />;
  if (!isFounderAccount) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-6 text-center">
        <p className="text-base font-bold">
          Switch to either the @ezrashamwama or @atgram account to open this workspace.
        </p>
      </div>
    );
  }

  return (
    <main className="fixed inset-0 z-[1200] flex h-[100dvh] flex-col overflow-hidden bg-background text-foreground">
      <header className="z-10 flex h-[calc(56px+env(safe-area-inset-top))] shrink-0 items-end bg-blue-700 px-3 pb-3 pt-[env(safe-area-inset-top)] text-white shadow-md">
        <div className="relative flex h-10 w-full items-center justify-center">
          <Link
            to="/feed"
            aria-label="Back"
            className="absolute left-0 flex h-10 w-10 items-center justify-center rounded-md hover:bg-white/15"
          >
            <ArrowLeft className="h-6 w-6" strokeWidth={3} />
          </Link>
          <h1 className="text-center text-base font-black tracking-wide">FOUNDER COMMAND CENTER</h1>
        </div>
      </header>

      <section
        aria-label="Founder Command Center workspace"
        className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain bg-background p-4"
      >
        {!activeTool && (
          <nav aria-label="Founder tools" className="grid grid-cols-2 items-stretch gap-3">
            <button
              type="button"
              onClick={() => setActiveTool("founder-access-setup")}
              className="flex min-h-24 flex-col justify-between rounded-2xl border-2 border-emerald-600 bg-card p-3 text-left shadow-sm transition-colors hover:bg-emerald-600/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            >
              <ShieldCheck className="h-6 w-6 text-emerald-600" />
              <span className="text-xs font-black leading-4">FOUNDER ACCESS SETUP</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTool("app-command")}
              className="flex min-h-24 flex-col justify-between rounded-2xl border-2 border-blue-600 bg-card p-3 text-left shadow-sm transition-colors hover:bg-blue-600/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <Bot className="h-6 w-6 text-blue-600" />
              <span className="text-xs font-black leading-4">APP COMMAND</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTool("occasion-themes")}
              className="flex min-h-24 flex-col justify-between rounded-2xl border-2 border-border bg-card p-3 text-left shadow-sm transition-colors hover:border-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <CalendarDays className="h-6 w-6 text-blue-600" />
              <span className="text-xs font-black leading-4">OCCASION THEMES</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTool("opening-screen-background")}
              className="flex min-h-24 flex-col justify-between rounded-2xl border-2 border-border bg-card p-3 text-left shadow-sm transition-colors hover:border-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <ImagePlus className="h-6 w-6 text-blue-600" />
              <span className="text-xs font-black leading-4">CUSTOM OPENING SCREEN BACKGROUND</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTool("app-wide-releases")}
              className="flex min-h-24 flex-col justify-between rounded-2xl border-2 border-border bg-card p-3 text-left shadow-sm transition-colors hover:border-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <Rocket className="h-6 w-6 text-blue-600" />
              <span className="text-xs font-black leading-4">
                APP-WIDE RELEASES &amp; APPROVALS
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTool("founder-overview")}
              className="flex min-h-24 flex-col justify-between rounded-2xl border-2 border-border bg-card p-3 text-left shadow-sm transition-colors hover:border-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <Globe2 className="h-6 w-6 text-blue-600" />
              <span className="text-xs font-black leading-4">WORKSPACE OVERVIEW</span>
            </button>
          </nav>
        )}
        {activeTool === "founder-access-setup" && (
          <>
            <button
              type="button"
              onClick={() => setActiveTool(null)}
              className="mb-3 inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-card px-3 text-sm font-black"
            >
              <ArrowLeft className="h-4 w-4" /> BACK TO FOUNDER TOOLS
            </button>
            <article
              id="founder-access-setup"
              className="scroll-mt-4 space-y-3 rounded-2xl border-2 border-emerald-600 bg-card p-4"
            >
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
                <h2 className="font-black">PERMANENT FOUNDER ACCESS SETUP</h2>
              </div>
              <p className="text-sm leading-6">
                This is the permanent profile ID for the account you are signed into now. Copy it,
                then repeat these steps while signed into the other founder account. The ID stays
                the same when you change your display name or username.
              </p>
              <div className="rounded-xl border border-border bg-background p-3">
                <p className="text-[11px] font-black uppercase text-muted-foreground">
                  CURRENT ACCOUNT
                </p>
                <p className="mt-1 text-sm font-black">@{me?.username ?? "unknown"}</p>
                <p
                  className="mt-3 break-all font-mono text-sm font-bold"
                  aria-label="Current account profile ID"
                >
                  {me?.id ?? "Profile ID unavailable"}
                </p>
              </div>
              <button
                type="button"
                disabled={!me?.id}
                onClick={async () => {
                  if (!me?.id) return;
                  try {
                    await navigator.clipboard.writeText(me.id);
                    setCopiedProfileId(true);
                    window.setTimeout(() => setCopiedProfileId(false), 2500);
                  } catch {
                    setCopiedProfileId(false);
                  }
                }}
                className="min-h-11 w-full rounded-xl bg-emerald-700 px-4 text-sm font-black text-white disabled:opacity-40"
              >
                {copiedProfileId ? "PROFILE ID COPIED" : "COPY CURRENT PROFILE ID"}
              </button>
              <p className="text-xs font-semibold leading-5 text-muted-foreground">
                Step 1: copy this ID while signed into @ezrashamwama. Step 2: switch to @atgram and
                copy that account's ID too. Send both IDs here so founder access can be tied to
                these permanent IDs instead of usernames.
              </p>
            </article>
          </>
        )}
        {activeTool === "founder-overview" && (
          <>
            <button
              type="button"
              onClick={() => setActiveTool(null)}
              className="mb-3 inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-card px-3 text-sm font-black"
            >
              <ArrowLeft className="h-4 w-4" /> BACK TO FOUNDER TOOLS
            </button>
            <div
              id="founder-overview"
              className="scroll-mt-4 rounded-2xl border border-border bg-card p-4"
            >
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-6 w-6 text-blue-600" />
                <h2 className="text-lg font-black">FOUNDER WORKSPACE</h2>
              </div>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Manage ATFUN app changes, opening-screen themes, custom backgrounds and releases
                from one workspace.
              </p>
              <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-black">
                <span className="rounded-full bg-blue-600/10 px-3 py-1.5 text-blue-700 dark:text-blue-300">
                  APP COMMAND
                </span>
                <span className="rounded-full bg-blue-600/10 px-3 py-1.5 text-blue-700 dark:text-blue-300">
                  OCCASION THEMES
                </span>
                <span className="rounded-full bg-blue-600/10 px-3 py-1.5 text-blue-700 dark:text-blue-300">
                  GLOBAL RELEASES
                </span>
              </div>
            </div>
          </>
        )}
        {activeTool === "app-command" && (
          <>
            <button
              type="button"
              onClick={() => setActiveTool(null)}
              className="mb-3 inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-card px-3 text-sm font-black"
            >
              <ArrowLeft className="h-4 w-4" /> BACK TO FOUNDER TOOLS
            </button>
            <article
              id="app-command"
              className="scroll-mt-4 space-y-3 rounded-2xl border-2 border-blue-600 bg-card p-4"
            >
              <div className="flex items-center gap-2">
                <Bot className="h-6 w-6 text-blue-600" />
                <h2 className="font-black">APP COMMAND</h2>
                <span className="ml-auto rounded-full bg-amber-500/15 px-2.5 py-1 text-[10px] font-black text-amber-700 dark:text-amber-300">
                  PREPARATION MODE
                </span>
              </div>
              <p className="text-sm leading-6">
                Tell ATFUN what you want changed in ordinary language, or dictate your instruction.
                The intended workflow analyses the app, edits the source, runs checks and prepares a
                preview for your approval.
              </p>
              <label htmlFor="founder-command" className="block text-xs font-black">
                YOUR APP INSTRUCTION
              </label>
              <textarea
                id="founder-command"
                value={command}
                onChange={(event) => {
                  setCommand(event.target.value);
                  setCommandPrepared(false);
                }}
                rows={5}
                placeholder="Example: Make the profile page background white in light mode and black in dark mode..."
                className="w-full resize-y rounded-xl border-2 border-border bg-background p-3 text-sm font-semibold outline-none focus:border-blue-600"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={startDictation}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border-2 border-blue-600 px-4 text-sm font-black text-blue-700 dark:text-blue-300"
                >
                  {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  {isListening ? "LISTENING…" : "DICTATE"}
                </button>
                <button
                  type="button"
                  disabled={!command.trim()}
                  onClick={() => setCommandPrepared(saveWorkspaceData({ command: command.trim() }))}
                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-black text-white disabled:opacity-40"
                >
                  <Sparkles className="h-4 w-4" /> SAVE COMMAND DRAFT
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={!command.trim()}
                  onClick={() =>
                    void navigator.clipboard
                      .writeText(command)
                      .then(() => setToolNotice("Command copied to clipboard."))
                      .catch(() => setToolNotice("Clipboard access was blocked by this browser."))
                  }
                  className="min-h-10 rounded-xl border border-border px-3 text-xs font-black disabled:opacity-40"
                >
                  COPY COMMAND
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCommand("");
                    setCommandPrepared(false);
                    saveWorkspaceData({ command: "" });
                  }}
                  className="min-h-10 rounded-xl border border-border px-3 text-xs font-black"
                >
                  CLEAR DRAFT
                </button>
              </div>
              {commandPrepared && (
                <div className="rounded-xl border border-amber-500/50 bg-amber-500/10 p-3 text-xs font-bold leading-5">
                  Your instruction is prepared in this screen only. Source-code analysis, edits,
                  test runs, preview approval and publishing are not connected yet.
                </div>
              )}
              <p className="text-xs font-semibold leading-5 text-muted-foreground">
                Secure code automation and deployment must be connected before commands can modify
                or publish the live app.
              </p>
            </article>
          </>
        )}
        {activeTool === "occasion-themes" && (
          <>
            <button
              type="button"
              onClick={() => setActiveTool(null)}
              className="mb-3 inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-card px-3 text-sm font-black"
            >
              <ArrowLeft className="h-4 w-4" /> BACK TO FOUNDER TOOLS
            </button>
            <article
              id="occasion-themes"
              className="scroll-mt-4 space-y-3 rounded-2xl border border-border bg-card p-4"
            >
              <div className="flex items-center gap-2">
                <CalendarDays className="h-6 w-6 text-blue-600" />
                <h2 className="font-black">AUTOMATIC OCCASION THEMES</h2>
              </div>
              <p className="text-sm leading-6">
                Set opening-screen themes for national and international occasions. National
                occasions should follow each user's selected country; the theme should activate and
                end automatically, then restore the normal background.
              </p>
              <label className="block text-xs font-black" htmlFor="occasion-country">
                COUNTRY FOR NATIONAL OCCASIONS
              </label>
              <select
                id="occasion-country"
                value={occasionCountry}
                onChange={(event) => setOccasionCountry(event.target.value)}
                className="h-11 w-full rounded-xl border-2 border-border bg-background px-3 text-sm font-bold"
              >
                <option>Kenya</option>
                <option>Uganda</option>
                <option>Tanzania</option>
                <option>Rwanda</option>
                <option>Nigeria</option>
                <option>Ghana</option>
                <option>South Africa</option>
                <option>United States</option>
                <option>United Kingdom</option>
                <option>All countries</option>
              </select>
              <label className="block text-xs font-black" htmlFor="occasion-type">
                OCCASION COVERAGE
              </label>
              <select
                id="occasion-type"
                value={occasionType}
                onChange={(event) => setOccasionType(event.target.value)}
                className="h-11 w-full rounded-xl border-2 border-border bg-background px-3 text-sm font-bold"
              >
                <option>National and international occasions</option>
                <option>National occasions only</option>
                <option>International occasions only</option>
              </select>
              <label className="flex items-center gap-3 rounded-xl border border-border p-3 text-sm font-bold">
                <input
                  type="checkbox"
                  checked={occasionEnabled}
                  onChange={(event) => setOccasionEnabled(event.target.checked)}
                  className="h-5 w-5 accent-blue-700"
                />
                Enable automatic occasion themes
              </label>
              <button
                type="button"
                onClick={() =>
                  setSavedOccasionSettings(
                    saveWorkspaceData({ occasionCountry, occasionType, occasionEnabled }),
                  )
                }
                className="min-h-11 w-full rounded-xl bg-blue-700 px-4 text-sm font-black text-white"
              >
                SAVE OCCASION SETTINGS ON THIS DEVICE
              </button>
              <button
                type="button"
                onClick={() => setOccasionPreview((value) => !value)}
                className="min-h-11 w-full rounded-xl border-2 border-blue-600 px-4 text-sm font-black text-blue-700 dark:text-blue-300"
              >
                {occasionPreview ? "HIDE SETTINGS PREVIEW" : "PREVIEW THEME SETTINGS"}
              </button>
              {occasionPreview && (
                <div className="rounded-xl bg-blue-700 p-3 text-white">
                  <p className="text-xs font-black">THEME SETTINGS PREVIEW</p>
                  <p className="mt-1 text-sm font-bold">
                    {occasionEnabled ? "Automatic themes enabled" : "Automatic themes paused"}
                  </p>
                  <p className="text-xs opacity-90">
                    {occasionType} · {occasionCountry}
                  </p>
                </div>
              )}
              <p className="text-xs font-semibold leading-5 text-amber-700 dark:text-amber-300">
                These are editable preview settings on this device. The shared occasion calendar and
                automatic scheduler are not connected yet.
              </p>
            </article>
          </>
        )}
        {activeTool === "opening-screen-background" && (
          <>
            <button
              type="button"
              onClick={() => setActiveTool(null)}
              className="mb-3 inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-card px-3 text-sm font-black"
            >
              <ArrowLeft className="h-4 w-4" /> BACK TO FOUNDER TOOLS
            </button>
            <article
              id="opening-screen-background"
              className="scroll-mt-4 space-y-3 rounded-2xl border border-border bg-card p-4"
            >
              <div className="flex items-center gap-2">
                <ImagePlus className="h-6 w-6 text-blue-600" />
                <h2 className="font-black">CUSTOM OPENING-SCREEN BACKGROUND</h2>
              </div>
              <p className="text-sm leading-6">
                Upload a background image or prepare a description for an AI-created image. Preview
                the image, then set its display period. A manual background takes priority over an
                occasion theme; when it expires, the automatic theme or normal background returns.
              </p>
              <label
                htmlFor="founder-background-file"
                className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-blue-600 px-3 text-sm font-black text-blue-700 dark:text-blue-300"
              >
                <Upload className="h-5 w-5" /> CHOOSE BACKGROUND IMAGE
              </label>
              <input
                id="founder-background-file"
                type="file"
                accept="image/*"
                onChange={(event) => {
                  setBackgroundFile(event.target.files?.[0] ?? null);
                  setBackgroundScheduled(false);
                }}
                className="sr-only"
              />
              {backgroundFile && (
                <div className="space-y-2 rounded-xl border border-border p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="min-w-0 truncate text-xs font-bold">{backgroundFile.name}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setBackgroundFile(null);
                        setBackgroundScheduled(false);
                      }}
                      aria-label="Remove selected image"
                      className="rounded-lg p-1 text-muted-foreground"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  {backgroundUrl && (
                    <img
                      src={backgroundUrl}
                      alt="Selected opening-screen background preview"
                      className="max-h-56 w-full rounded-lg object-cover"
                    />
                  )}
                  <p className="text-[11px] font-semibold text-muted-foreground">
                    Local preview only. Image has not been uploaded or published.
                  </p>
                </div>
              )}
              <label htmlFor="founder-ai-background" className="block text-xs font-black">
                AI BACKGROUND DESCRIPTION
              </label>
              <textarea
                id="founder-ai-background"
                value={backgroundPrompt}
                onChange={(event) => setBackgroundPrompt(event.target.value)}
                rows={3}
                placeholder="Describe the opening-screen image you want AI to create..."
                className="w-full resize-y rounded-xl border-2 border-border bg-background p-3 text-sm font-semibold outline-none focus:border-blue-600"
              />
              <button
                type="button"
                disabled={!backgroundPrompt.trim()}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border-2 border-border px-4 text-sm font-black opacity-60"
                title="AI image generation service is not connected"
              >
                <Sparkles className="h-4 w-4" /> AI GENERATION NOT CONNECTED
              </button>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="founder-background-start"
                    className="mb-1 block text-xs font-black"
                  >
                    START DATE
                  </label>
                  <input
                    id="founder-background-start"
                    type="datetime-local"
                    value={backgroundStart}
                    onChange={(event) => {
                      setBackgroundStart(event.target.value);
                      setBackgroundScheduled(false);
                    }}
                    className="h-11 w-full min-w-0 rounded-xl border-2 border-border bg-background px-2 text-xs font-bold"
                  />
                </div>
                <div>
                  <label htmlFor="founder-background-end" className="mb-1 block text-xs font-black">
                    END DATE
                  </label>
                  <input
                    id="founder-background-end"
                    type="datetime-local"
                    value={backgroundEnd}
                    onChange={(event) => {
                      setBackgroundEnd(event.target.value);
                      setBackgroundScheduled(false);
                    }}
                    className="h-11 w-full min-w-0 rounded-xl border-2 border-border bg-background px-2 text-xs font-bold"
                  />
                </div>
              </div>
              <button
                type="button"
                disabled={
                  !backgroundFile ||
                  !backgroundStart ||
                  !backgroundEnd ||
                  new Date(backgroundEnd) <= new Date(backgroundStart)
                }
                onClick={() => {
                  if (
                    !backgroundFile ||
                    !backgroundStart ||
                    !backgroundEnd ||
                    new Date(backgroundStart) <= new Date() ||
                    new Date(backgroundEnd) <= new Date(backgroundStart)
                  ) {
                    setToolNotice("Choose a future start date and an end date after the start.");
                    return;
                  }
                  if (backgroundFile.size > 2 * 1024 * 1024) {
                    setToolNotice("Choose an image no larger than 2 MB for local saving.");
                    return;
                  }
                  const reader = new FileReader();
                  reader.onload = () => {
                    const dataUrl = typeof reader.result === "string" ? reader.result : "";
                    const saved = saveWorkspaceData({
                      backgroundPrompt,
                      backgroundStart,
                      backgroundEnd,
                      backgroundDataUrl: dataUrl,
                      backgroundFileName: backgroundFile.name,
                      backgroundScheduled: true,
                    });
                    if (saved) {
                      setSavedBackgroundPreview(dataUrl);
                      setBackgroundScheduled(true);
                    }
                  };
                  reader.onerror = () => setToolNotice("The selected image could not be read.");
                  reader.readAsDataURL(backgroundFile);
                }}
                className="min-h-11 w-full rounded-xl bg-blue-700 px-4 text-sm font-black text-white disabled:opacity-40"
              >
                SAVE BACKGROUND SCHEDULE ON THIS DEVICE
              </button>
              {backgroundScheduled && (
                <div className="rounded-xl border border-amber-500/50 bg-amber-500/10 p-3 text-xs font-bold leading-5">
                  Schedule prepared locally for {backgroundFile?.name}. It has not been saved to a
                  shared service or made visible to other ATFUN users.
                </div>
              )}
            </article>
          </>
        )}
        {activeTool === "app-wide-releases" && (
          <>
            <button
              type="button"
              onClick={() => setActiveTool(null)}
              className="mb-3 inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-card px-3 text-sm font-black"
            >
              <ArrowLeft className="h-4 w-4" /> BACK TO FOUNDER TOOLS
            </button>
            <article
              id="app-wide-releases"
              className="scroll-mt-4 space-y-3 rounded-2xl border border-border bg-card p-4"
            >
              <div className="flex items-center gap-2">
                <Globe2 className="h-6 w-6 text-blue-600" />
                <h2 className="font-black">APP-WIDE RELEASES</h2>
              </div>
              <p className="text-sm leading-6">
                Approved changes should be released to everyone using ATFUN. Web app releases can
                roll out automatically when the app's deployment and caching strategy supports it;
                native store releases follow their own review and update process.
              </p>
              <div className="rounded-xl border border-border p-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-blue-600" />
                  <p className="text-sm font-black">APPROVAL BEFORE PUBLISHING</p>
                </div>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  Planned flow: review source changes → run checks → inspect preview → approve →
                  publish to all users.
                </p>
              </div>
              <button
                type="button"
                disabled
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-black text-white opacity-50"
                title="Release pipeline is not connected"
              >
                <Rocket className="h-4 w-4" /> RELEASE PIPELINE NOT CONNECTED
              </button>
              <p className="text-xs font-semibold leading-5 text-amber-700 dark:text-amber-300">
                No live app changes are published from this screen yet. A secure release service and
                approval pipeline still need to be connected.
              </p>
            </article>
          </>
        )}
      </section>

      {toolNotice && (
        <div
          role="status"
          aria-live="polite"
          className="shrink-0 border-t border-border bg-card px-4 py-2 text-xs font-bold"
        >
          {toolNotice}
        </div>
      )}
      <footer
        aria-label="Blank bottom navigation bar"
        className="h-[calc(56px+env(safe-area-inset-bottom))] shrink-0 bg-blue-700 pb-[env(safe-area-inset-bottom)]"
      />
    </main>
  );
}
