import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import {
  Bot,
  ArrowLeft,
  Menu,
  Copy,
  ImagePlus,
  Paperclip,
  FileText,
  Video,
  X,
  Mic,
  Pause,
  Pencil,
  Pin,
  Plus,
  Search,
  Send,
  Download,
  Folder,
  FolderPlus,
  Share2,
  Square,
  Trash2,
  Volume2,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { editAiMessage, regenerateAiResponse, sendAiMessage } from "@/lib/ai-assistant.functions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Msg = { id: string; role: "user" | "assistant"; content: string };
type SpeechRecognitionEventLike = {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
};
type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
};
type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function InlineText({ text }: { text: string }) {
  return (
    <>
      {text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((part, i) => {
        if (part.startsWith("`") && part.endsWith("`"))
          return (
            <code key={i} className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.9em]">
              {part.slice(1, -1)}
            </code>
          );
        if (part.startsWith("**") && part.endsWith("**"))
          return (
            <strong key={i} className="font-semibold">
              {part.slice(2, -2)}
            </strong>
          );
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}

function messageContentParts(content: string) {
  const marker = "\\n\\n<ATFUN_ATTACHMENTS>";
  const start = content.lastIndexOf(marker);
  const endTag = "</ATFUN_ATTACHMENTS>";
  if (start < 0 || !content.endsWith(endTag))
    return { text: content, files: [] as Array<{ name: string; kind: string }> };
  try {
    const files = JSON.parse(content.slice(start + marker.length, -endTag.length)) as Array<{
      name: string;
      kind: string;
    }>;
    return { text: content.slice(0, start).trimEnd(), files };
  } catch {
    return { text: content, files: [] as Array<{ name: string; kind: string }> };
  }
}

function FormattedMessage({ content }: { content: string }) {
  const lines = messageContentParts(content).text.split("\n");
  const blocks: {
    type: "code" | "heading" | "ul" | "ol" | "p";
    text: string;
    items?: string[];
    language?: string;
  }[] = [];
  for (let i = 0; i < lines.length;) {
    const line = lines[i] ?? "";
    if (line.trim().startsWith("```")) {
      const language = line.trim().slice(3).trim();
      const code: string[] = [];
      i++;
      while (i < lines.length) {
        const codeLine = lines[i];
        if (codeLine === undefined || codeLine.trim().startsWith("```")) break;
        code.push(codeLine);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ type: "code", text: code.join("\n"), language });
      continue;
    }
    const heading = line.match(/^#{1,3}\s+(.+)$/);
    const headingText = heading?.[1];
    if (headingText) {
      blocks.push({ type: "heading", text: headingText });
      i++;
      continue;
    }
    if (/^\s*[-*•]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length) {
        const itemLine = lines[i];
        if (itemLine === undefined || !/^\s*[-*•]\s+/.test(itemLine)) break;
        items.push(itemLine.replace(/^\s*[-*•]\s+/, ""));
        i++;
      }
      blocks.push({ type: "ul", text: "", items });
      continue;
    }
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length) {
        const itemLine = lines[i];
        if (itemLine === undefined || !/^\s*\d+[.)]\s+/.test(itemLine)) break;
        items.push(itemLine.replace(/^\s*\d+[.)]\s+/, ""));
        i++;
      }
      blocks.push({ type: "ol", text: "", items });
      continue;
    }
    if (!line.trim()) {
      i++;
      continue;
    }
    const paragraph: string[] = [line];
    i++;
    while (i < lines.length) {
      const nextLine = lines[i];
      if (
        nextLine === undefined ||
        !nextLine.trim() ||
        /^#{1,3}\s+/.test(nextLine) ||
        /^\s*[-*•]\s+/.test(nextLine) ||
        /^\s*\d+[.)]\s+/.test(nextLine) ||
        nextLine.trim().startsWith("```")
      )
        break;
      paragraph.push(nextLine);
      i++;
    }
    blocks.push({ type: "p", text: paragraph.join(" ") });
  }
  return (
    <div className="space-y-3 text-[15px] font-medium leading-7 text-foreground">
      {blocks.map((block, i) => {
        if (block.type === "code")
          return (
            <div key={i} className="overflow-hidden rounded-xl border border-border bg-muted/70">
              <div className="flex items-center justify-between border-b border-border/70 px-3 py-2">
                <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  {block.language || "Code"}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 rounded-md px-2 text-[11px]"
                  onClick={() =>
                    navigator.clipboard
                      .writeText(block.text)
                      .then(() => toast.success("Code copied"))
                      .catch(() => toast.error("Couldn't copy code"))
                  }
                >
                  <Copy className="mr-1 h-3 w-3" /> Copy code
                </Button>
              </div>
              <pre className="max-w-full overflow-x-auto p-4 text-xs leading-6">
                <code className="font-mono">{block.text}</code>
              </pre>
            </div>
          );
        if (block.type === "heading")
          return (
            <h3 key={i} className="pt-1 text-base font-semibold">
              <InlineText text={block.text} />
            </h3>
          );
        if (block.type === "ul")
          return (
            <ul key={i} className="list-disc space-y-1 pl-6">
              {block.items?.map((item, j) => (
                <li key={j}>
                  <InlineText text={item} />
                </li>
              ))}
            </ul>
          );
        if (block.type === "ol")
          return (
            <ol key={i} className="list-decimal space-y-1 pl-6">
              {block.items?.map((item, j) => (
                <li key={j}>
                  <InlineText text={item} />
                </li>
              ))}
            </ol>
          );
        return (
          <p key={i} className="whitespace-pre-wrap">
            <InlineText text={block.text} />
          </p>
        );
      })}
    </div>
  );
}

async function sampleVideoFrames(file: File): Promise<File[]> {
  const url = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.preload = "metadata";
  video.muted = true;
  video.playsInline = true;
  video.src = url;
  try {
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error("Could not read this video"));
    });
    const duration = Number.isFinite(video.duration) ? video.duration : 0;
    if (!duration) return [];
    const times = [
      ...new Set([Math.min(0.5, duration / 4), duration / 2, Math.max(0, duration - 0.5)]),
    ];
    const frames: File[] = [];
    for (const [index, time] of times.entries()) {
      video.currentTime = time;
      await new Promise<void>((resolve, reject) => {
        video.onseeked = () => resolve();
        video.onerror = () => reject(new Error("Could not sample this video"));
      });
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight));
      canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
      canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
      const context = canvas.getContext("2d");
      if (!context) continue;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.82),
      );
      if (blob)
        frames.push(
          new File([blob], `${file.name}-frame-${index + 1}.jpg`, { type: "image/jpeg" }),
        );
    }
    return frames;
  } finally {
    URL.revokeObjectURL(url);
    video.removeAttribute("src");
    video.load();
  }
}

function captionsIn(text: string) {
  return text
    .split("\n")
    .map((l) => l.match(/^\s*(?:[-*\d.]+\s*)?\**Caption:?\**\s*(.+)$/i)?.[1]?.trim())
    .filter((c): c is string => !!c);
}

export function AiChat({ userId, threadId }: { userId: string; threadId: string | null }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const send = useServerFn(sendAiMessage);
  const regenerate = useServerFn(regenerateAiResponse);
  const editMessage = useServerFn(editAiMessage);
  const [text, setText] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [regenerating, setRegenerating] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [chatSearch, setChatSearch] = useState("");
  const [aiMenuOpen, setAiMenuOpen] = useState(false);
  const [pinnedThreadIds, setPinnedThreadIds] = useState<string[]>([]);
  const [chatFolders, setChatFolders] = useState<string[]>([]);
  const [threadFolders, setThreadFolders] = useState<Record<string, string>>({});
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [messageSearch, setMessageSearch] = useState("");
  const [listening, setListening] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState("");
  const [responseLanguage, setResponseLanguage] = useState("auto");
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const speechUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return () => {
      const recognition = recognitionRef.current;
      recognitionRef.current = null;
      recognition?.stop();
    };
  }, []);

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const synthesis = window.speechSynthesis;
    const updateVoices = () => setAvailableVoices(synthesis.getVoices());
    updateVoices();
    synthesis.addEventListener("voiceschanged", updateVoices);
    return () => {
      synthesis.removeEventListener("voiceschanged", updateVoices);
      synthesis.cancel();
      speechUtteranceRef.current = null;
    };
  }, []);

  const threads = useQuery({
    queryKey: ["ai-threads", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("ai_conversations")
        .select("id, title, updated_at")
        .order("updated_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
  });
  const messages = useQuery({
    queryKey: ["ai-messages", threadId],
    enabled: !!threadId,
    queryFn: async () => {
      if (!threadId) return [];
      const { data, error } = await supabase
        .from("ai_messages")
        .select("id, role, content")
        .eq("conversation_id", threadId)
        .order("created_at");
      if (error) throw error;
      return data as Msg[];
    },
  });

  useEffect(() => {
    try {
      const stored = localStorage.getItem(`atfun-ai-pinned-${userId}`);
      setPinnedThreadIds(stored ? (JSON.parse(stored) as string[]) : []);
    } catch {
      setPinnedThreadIds([]);
    }
  }, [userId]);

  function togglePinnedThread(id: string) {
    setPinnedThreadIds((current) => {
      const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
      try {
        localStorage.setItem(`atfun-ai-pinned-${userId}`, JSON.stringify(next));
      } catch {
        toast.error("Couldn't save pinned conversations on this device");
      }
      return next;
    });
  }

  useEffect(() => {
    try {
      setChatFolders(JSON.parse(localStorage.getItem(`atfun-ai-folders-${userId}`) || "[]"));
      setThreadFolders(
        JSON.parse(localStorage.getItem(`atfun-ai-thread-folders-${userId}`) || "{}"),
      );
    } catch {
      setChatFolders([]);
      setThreadFolders({});
    }
  }, [userId]);

  function saveFolders(folders: string[], assignments: Record<string, string>) {
    setChatFolders(folders);
    setThreadFolders(assignments);
    try {
      localStorage.setItem(`atfun-ai-folders-${userId}`, JSON.stringify(folders));
      localStorage.setItem(`atfun-ai-thread-folders-${userId}`, JSON.stringify(assignments));
    } catch {
      toast.error("Couldn't save conversation folders on this device");
    }
  }

  function createChatFolder() {
    const name = window.prompt("Name your new folder");
    if (name === null) return;
    const cleanName = name.trim().slice(0, 32);
    if (!cleanName) {
      toast.error("Folder name cannot be empty");
      return;
    }
    if (chatFolders.some((folder) => folder.toLowerCase() === cleanName.toLowerCase())) {
      toast.error("A folder with that name already exists");
      return;
    }
    saveFolders([...chatFolders, cleanName], threadFolders);
    setSelectedFolder(cleanName);
    toast.success("Folder created");
  }

  function manageChatFolder(folder: string) {
    const action = window.prompt(
      `Folder: ${folder}\nType R to rename or D to delete this folder.`,
      "R",
    );
    if (action === null) return;
    if (action.trim().toLowerCase() === "r") {
      const nextName = window.prompt("Enter the new folder name", folder);
      if (nextName === null) return;
      const cleanName = nextName.trim().slice(0, 32);
      if (!cleanName) {
        toast.error("Folder name cannot be empty");
        return;
      }
      if (
        chatFolders.some(
          (item) => item !== folder && item.toLowerCase() === cleanName.toLowerCase(),
        )
      ) {
        toast.error("A folder with that name already exists");
        return;
      }
      const nextFolders = chatFolders.map((item) => (item === folder ? cleanName : item));
      const nextAssignments = Object.fromEntries(
        Object.entries(threadFolders).map(([id, value]) => [
          id,
          value === folder ? cleanName : value,
        ]),
      );
      saveFolders(nextFolders, nextAssignments);
      setSelectedFolder((current) => (current === folder ? cleanName : current));
      toast.success("Folder renamed");
      return;
    }
    if (action.trim().toLowerCase() === "d") {
      if (!window.confirm(`Delete "${folder}"? Conversations inside it will move to Unfiled.`))
        return;
      const nextFolders = chatFolders.filter((item) => item !== folder);
      const nextAssignments = Object.fromEntries(
        Object.entries(threadFolders).filter(([, value]) => value !== folder),
      );
      saveFolders(nextFolders, nextAssignments);
      setSelectedFolder((current) => (current === folder ? null : current));
      toast.success("Folder deleted; conversations moved to Unfiled");
      return;
    }
    toast("No folder changes made");
  }

  function moveChatToFolder(id: string) {
    if (!chatFolders.length) {
      toast("Create a folder first");
      return;
    }
    const current = threadFolders[id] || "Unfiled";
    const choice = window.prompt(
      `Move conversation to a folder. Available: Unfiled, ${chatFolders.join(", ")}`,
      current,
    );
    if (choice === null) return;
    const cleanChoice = choice.trim();
    if (cleanChoice.toLowerCase() === "unfiled") {
      const next = { ...threadFolders };
      delete next[id];
      saveFolders(chatFolders, next);
      toast.success("Conversation moved to Unfiled");
      return;
    }
    const folder = chatFolders.find((item) => item.toLowerCase() === cleanChoice.toLowerCase());
    if (!folder) {
      toast.error("That folder doesn't exist");
      return;
    }
    saveFolders(chatFolders, { ...threadFolders, [id]: folder });
    toast.success(`Moved to ${folder}`);
  }

  const visibleThreads = (threads.data ?? [])
    .filter((t) => t.title.toLowerCase().includes(chatSearch.trim().toLowerCase()))
    .filter((t) => selectedFolder === null || (threadFolders[t.id] || "Unfiled") === selectedFolder)
    .sort(
      (a, b) => Number(pinnedThreadIds.includes(b.id)) - Number(pinnedThreadIds.includes(a.id)),
    );
  const currentTitle = threads.data?.find((t) => t.id === threadId)?.title;
  const list: Msg[] = [
    ...(messages.data ?? []),
    ...(pending ? [{ id: "pending", role: "user" as const, content: pending }] : []),
  ];
  const lastAssistantId = [...(messages.data ?? [])]
    .reverse()
    .find((message) => message.role === "assistant")?.id;
  const matchingMessages = messageSearch.trim()
    ? list.filter((message) =>
        message.content.toLowerCase().includes(messageSearch.trim().toLowerCase()),
      )
    : list;
  useEffect(() => {
    setMessageSearch("");
  }, [threadId]);

  useEffect(() => {
    inputRef.current?.focus();
  }, [threadId, pending]);
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [list.length]);

  function toggleVoiceInput() {
    const activeRecognition = recognitionRef.current;
    if (activeRecognition) {
      activeRecognition.stop();
      return;
    }

    const speechWindow = window as Window & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const Recognition = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!Recognition) {
      toast.error("Voice input isn't supported in this browser");
      return;
    }

    const recognition = new Recognition();
    recognition.lang = navigator.language || "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const latestResult = event.results[event.results.length - 1];
      const transcript = latestResult?.[0]?.transcript?.trim();
      if (transcript) {
        setText((current) => `${current}${current.trim() ? " " : ""}${transcript}`);
      }
    };
    recognition.onerror = () => {
      recognitionRef.current = null;
      setListening(false);
      toast.error("Voice input stopped. Check microphone permissions and try again.");
    };
    recognition.onend = () => {
      if (recognitionRef.current === recognition) recognitionRef.current = null;
      setListening(false);
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
    } catch {
      recognitionRef.current = null;
      setListening(false);
      toast.error("Couldn't start voice input. Check microphone permissions and try again.");
    }
  }

  function toggleReadAloud(message: Msg) {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      toast.error("Read aloud isn't supported in this browser");
      return;
    }

    const synthesis = window.speechSynthesis;
    if (speakingMessageId === message.id) {
      speechUtteranceRef.current = null;
      synthesis.cancel();
      setSpeakingMessageId(null);
      return;
    }

    speechUtteranceRef.current = null;
    synthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message.content);
    const selectedVoice = availableVoices.find((voice) => voice.voiceURI === selectedVoiceURI);
    if (selectedVoice) utterance.voice = selectedVoice;
    const spokenLanguageByResponse: Record<string, string> = {
      English: "en",
      Kiswahili: "sw",
      French: "fr",
      Spanish: "es",
      Arabic: "ar",
      Portuguese: "pt",
      German: "de",
      Hindi: "hi",
      Chinese: "zh",
      Japanese: "ja",
    };
    const spokenLanguage = spokenLanguageByResponse[responseLanguage];
    if (!selectedVoice && spokenLanguage) utterance.lang = spokenLanguage;
    const finishSpeaking = () => {
      if (speechUtteranceRef.current !== utterance) return;
      speechUtteranceRef.current = null;
      setSpeakingMessageId(null);
    };
    utterance.onend = finishSpeaking;
    utterance.onerror = finishSpeaking;
    speechUtteranceRef.current = utterance;
    try {
      synthesis.speak(utterance);
      setSpeakingMessageId(message.id);
    } catch {
      speechUtteranceRef.current = null;
      setSpeakingMessageId(null);
      toast.error("Couldn't read this answer aloud");
    }
  }

  function addAttachments(fileList: FileList | null) {
    if (!fileList?.length) return;
    const incoming = Array.from(fileList);
    const allowed = incoming.filter(
      (file) =>
        file.type.startsWith("image/") ||
        file.type.startsWith("video/") ||
        file.size <= 20 * 1024 * 1024,
    );
    if (allowed.length !== incoming.length)
      toast.error("Audio and document attachments must be 20 MB or smaller.");
    setAttachments((current) => {
      const next = [...current, ...allowed].slice(0, 5);
      if (current.length + allowed.length > 5)
        toast.error("You can attach up to 5 files per message");
      return next;
    });
  }

  async function submit(value = text) {
    const v = value.trim();
    if ((!v && !attachments.length) || pending) return;
    const chosenFiles = [...attachments];
    setText("");
    setAttachments([]);
    setError(null);
    setPending(v || chosenFiles.map((file) => file.name).join(", "));

    try {
      if (editingMessageId && threadId) {
        const res = await editMessage({
          data: {
            conversationId: threadId,
            messageId: editingMessageId,
            text: v,
            language: responseLanguage,
          },
        });
        if (res.error) {
          setError(res.error);
          setText(v);
          setAttachments(chosenFiles);
        } else {
          setEditingMessageId(null);
          await qc.invalidateQueries({ queryKey: ["ai-messages", threadId] });
          qc.invalidateQueries({ queryKey: ["ai-threads", userId] });
          toast.success("Message updated and resent");
        }
        return;
      }
      const uploadedAttachments: Array<{
        path: string;
        name: string;
        mimeType: string;
        size: number;
        kind: "image" | "pdf" | "text" | "video" | "video-frame" | "other";
      }> = [];
      for (const file of chosenFiles) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100);
        const path = `${userId}/ai-attachments/${crypto.randomUUID()}-${safeName}`;
        const { error: uploadError } = await supabase.storage.from("media").upload(path, file, {
          contentType: file.type || "application/octet-stream",
          upsert: false,
        });
        if (uploadError) throw uploadError;
        const mimeType = file.type || "application/octet-stream";
        const kind = mimeType.startsWith("image/")
          ? "image"
          : mimeType === "application/pdf"
            ? "pdf"
            : mimeType.startsWith("text/") || /\\.(txt|md|csv|json|xml)$/i.test(file.name)
              ? "text"
              : mimeType.startsWith("video/")
                ? "video"
                : "other";
        uploadedAttachments.push({ path, name: file.name, mimeType, size: file.size, kind });
        if (kind === "video") {
          const frames = await sampleVideoFrames(file);
          for (const frame of frames) {
            const framePath = `${userId}/ai-attachments/${crypto.randomUUID()}-${frame.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
            const { error: frameError } = await supabase.storage
              .from("media")
              .upload(framePath, frame, { contentType: "image/jpeg", upsert: false });
            if (frameError) throw frameError;
            uploadedAttachments.push({
              path: framePath,
              name: frame.name,
              mimeType: "image/jpeg",
              size: frame.size,
              kind: "video-frame",
            });
          }
        }
      }
      const res = await send({
        data: {
          conversationId: threadId,
          text: v || "Please review my attachments.",
          attachments: uploadedAttachments,
        },
      });
      if (res.error) {
        setError(res.error);
        setText(v);
        setAttachments(chosenFiles);
      }
      if (res.conversationId) {
        await qc.invalidateQueries({ queryKey: ["ai-messages", res.conversationId] });
        qc.invalidateQueries({ queryKey: ["ai-threads", userId] });
        if (res.conversationId !== threadId)
          navigate({ to: "/ai/$threadId", params: { threadId: res.conversationId } });
      }
    } catch {
      setError("Couldn't reach ATFUN AI. Your message is still here—please try again.");
      setText(v);
      setAttachments(chosenFiles);
    } finally {
      setPending(null);
    }
  }

  async function regenerateLastAnswer() {
    if (!threadId || regenerating || pending) return;
    setRegenerating(true);
    setError(null);
    try {
      const res = await regenerate({
        data: { conversationId: threadId, language: responseLanguage },
      });
      if (res.error) {
        setError(res.error);
        toast.error(res.error);
      } else {
        await qc.invalidateQueries({ queryKey: ["ai-messages", threadId] });
        toast.success("A new answer is ready");
      }
    } catch {
      setError("Couldn't regenerate this answer. Please try again.");
      toast.error("Couldn't regenerate this answer");
    } finally {
      setRegenerating(false);
    }
  }

  async function remove(id: string) {
    if (!confirm("Delete this chat?")) return;
    const { error } = await supabase.from("ai_conversations").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    qc.invalidateQueries({ queryKey: ["ai-threads", userId] });
    if (id === threadId) navigate({ to: "/ai" });
  }

  return (
    <div className="relative flex h-[100dvh] min-h-0 flex-col overflow-hidden bg-background pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] text-foreground">
      <header className="fixed inset-x-0 top-[env(safe-area-inset-top)] z-[80] flex h-10 shrink-0 items-center gap-2 border-b border-blue-800 bg-blue-700 px-2 text-white">
        <button
          type="button"
          onClick={() => navigate({ to: "/feed" })}
          aria-label="Back to ATFUN"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-white hover:bg-white/15"
        >
          <ArrowLeft className="h-7 w-7 stroke-[3]" />
        </button>
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-black">
            <Bot className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex min-w-0 items-center gap-1">
              <h1 className="truncate text-sm font-semibold tracking-tight">
                {currentTitle || "ATFUN AI"}
              </h1>
              {threadId && (
                <button
                  type="button"
                  aria-label="Rename conversation"
                  title="Rename conversation"
                  className="shrink-0 rounded-md p-1 text-white/80 hover:bg-white/15 hover:text-white"
                  onClick={async () => {
                    const proposed = window.prompt("Rename this conversation", currentTitle || "");
                    if (proposed === null) return;
                    const title = proposed.trim().slice(0, 80);
                    if (!title) {
                      toast.error("Conversation title cannot be empty");
                      return;
                    }
                    if (title === currentTitle) return;
                    const { error } = await supabase
                      .from("ai_conversations")
                      .update({ title, updated_at: new Date().toISOString() })
                      .eq("id", threadId);
                    if (error) {
                      toast.error("Couldn't rename this conversation");
                      return;
                    }
                    await qc.invalidateQueries({ queryKey: ["ai-threads", userId] });
                    toast.success("Conversation renamed");
                  }}
                >
                  <Pencil className="h-3 w-3" />
                </button>
              )}
            </div>
            <p className="text-[9px] font-bold text-white/80">Your everyday assistant</p>
          </div>
        </div>
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="h-9 rounded-full px-3 text-white hover:bg-white/15 hover:text-white"
        >
          <Link to="/ai">
            <Plus className="mr-1 h-4 w-4" /> New chat
          </Link>
        </Button>
      </header>
      <div className="fixed inset-x-0 top-[calc(env(safe-area-inset-top)+2.5rem)] z-[80] flex h-9 shrink-0 items-center border-b border-blue-800 bg-blue-700 px-2 text-white md:hidden">
        <button
          type="button"
          onClick={() => setAiMenuOpen((open) => !open)}
          aria-label={aiMenuOpen ? "Close ATFUN AI menu" : "Open ATFUN AI menu"}
          aria-expanded={aiMenuOpen}
          className="flex h-8 w-9 items-center justify-center rounded-md text-white hover:bg-white/15"
        >
          <Menu className="h-6 w-6 stroke-[2.8]" />
        </button>
      </div>
      <div className="h-[76px] shrink-0 md:h-10" aria-hidden="true" />
      {aiMenuOpen && (
        <div className="fixed inset-0 z-[100] md:hidden">
          <button
            type="button"
            aria-label="Close ATFUN AI menu"
            onClick={() => setAiMenuOpen(false)}
            className="absolute inset-0 bg-black/45"
          />
          <aside className="absolute left-0 top-0 flex h-[100dvh] w-[min(82vw,320px)] flex-col overflow-y-auto bg-blue-700 px-4 pb-6 pt-[max(env(safe-area-inset-top),1rem)] text-white shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <span className="text-base font-bold">ATFUN AI</span>
              <button
                type="button"
                onClick={() => setAiMenuOpen(false)}
                aria-label="Close menu"
                className="p-1 text-xl font-bold"
              >
                ×
              </button>
            </div>
            <Link
              to="/ai"
              onClick={() => setAiMenuOpen(false)}
              className="mb-4 flex items-center gap-2 py-2 text-sm font-bold"
            >
              <Plus className="h-4 w-4" /> New chat
            </Link>
            <div className="mb-2 flex items-center gap-2 border-b border-white/40 px-2 py-2">
              <Search className="h-4 w-4 text-muted-foreground" />
              <input
                value={chatSearch}
                onChange={(event) => setChatSearch(event.target.value)}
                placeholder="Search conversations"
                className="min-w-0 flex-1 bg-transparent text-xs font-bold text-white outline-none placeholder:text-white/75"
              />
            </div>
            <div className="mb-4 border-b border-white/30 pb-4">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-white">
                Organize chats
              </p>
              <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setSelectedFolder(null)}
                  className={cn(
                    "py-1",
                    selectedFolder === null
                      ? "text-white underline underline-offset-4"
                      : "text-white/75",
                  )}
                >
                  All chats
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedFolder("Unfiled")}
                  className={cn(
                    "py-1",
                    selectedFolder === "Unfiled"
                      ? "text-white underline underline-offset-4"
                      : "text-white/75",
                  )}
                >
                  Unfiled
                </button>
                <button
                  type="button"
                  onClick={createChatFolder}
                  className="flex items-center gap-1 py-1 text-white"
                >
                  <FolderPlus className="h-3.5 w-3.5" /> New folder
                </button>
              </div>
              {chatFolders.length > 0 && (
                <div className="mt-2 space-y-1">
                  {chatFolders.map((folder) => (
                    <div key={folder} className="flex items-center gap-2 py-1 text-xs font-bold">
                      <button
                        type="button"
                        onClick={() => setSelectedFolder(folder)}
                        className="min-w-0 flex-1 truncate text-left"
                      >
                        {folder}
                      </button>
                      <button
                        type="button"
                        onClick={() => manageChatFolder(folder)}
                        aria-label={"Manage " + folder + " folder"}
                        className="p-1"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="mb-4 border-b border-white/30 pb-4">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-white">
                Find in this chat
              </p>
              <div className="flex items-center gap-2 border-b border-white/40 px-1 py-2">
                <Search className="h-4 w-4 shrink-0 text-white/80" />
                <input
                  value={messageSearch}
                  onChange={(event) => setMessageSearch(event.target.value)}
                  placeholder="Search messages"
                  className="min-w-0 flex-1 bg-transparent text-xs font-bold text-white outline-none placeholder:text-white/70"
                />
              </div>
              {messageSearch && (
                <button
                  type="button"
                  onClick={() => setMessageSearch("")}
                  className="mt-2 text-xs font-bold text-white underline"
                >
                  Clear message search
                </button>
              )}
            </div>
            <div className="mb-4 space-y-2 border-b border-white/30 pb-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-white">
                Response language
              </p>
              <select
                id="atfun-ai-language"
                value={responseLanguage}
                onChange={(event) => setResponseLanguage(event.target.value)}
                className="w-full border-b border-white/50 bg-transparent px-1 py-2 text-xs font-bold text-white"
              >
                <option value="auto">Auto-detect</option>
                <option value="English">English</option>
                <option value="Kiswahili">Kiswahili</option>
                <option value="French">French</option>
                <option value="Spanish">Spanish</option>
                <option value="Arabic">Arabic</option>
                <option value="Portuguese">Portuguese</option>
                <option value="German">German</option>
                <option value="Hindi">Hindi</option>
                <option value="Chinese">Chinese</option>
                <option value="Japanese">Japanese</option>
              </select>
              <p className="pt-1 text-[10px] font-bold uppercase tracking-wider text-white">
                Read-aloud voice
              </p>
              <select
                id="atfun-ai-voice"
                value={selectedVoiceURI}
                onChange={(event) => setSelectedVoiceURI(event.target.value)}
                className="w-full border-b border-white/50 bg-transparent px-1 py-2 text-xs font-bold text-white"
                disabled={!availableVoices.length}
              >
                <option value="">Device default</option>
                {availableVoices.map((voice) => (
                  <option key={voice.voiceURI} value={voice.voiceURI}>
                    {voice.name}
                    {voice.default ? " (Default)" : ""} · {voice.lang}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              {visibleThreads.map((chat) => (
                <div
                  key={chat.id}
                  className="flex items-center gap-2 px-2 py-2 text-xs font-bold hover:bg-white/15"
                >
                  <Link
                    to="/ai/$threadId"
                    params={{ threadId: chat.id }}
                    onClick={() => setAiMenuOpen(false)}
                    className="min-w-0 flex-1 truncate font-bold"
                  >
                    {chat.title}
                  </Link>
                  <button
                    type="button"
                    onClick={() => togglePinnedThread(chat.id)}
                    aria-label="Pin or unpin conversation"
                  >
                    <Pin className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveChatToFolder(chat.id)}
                    aria-label="Move conversation to folder"
                  >
                    <Folder className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(chat.id)}
                    aria-label="Delete conversation"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
              {!visibleThreads.length && (
                <p className="px-2 py-3 text-xs font-bold text-white/80">No conversations found.</p>
              )}
            </div>
          </aside>
        </div>
      )}

      {threads.data && threads.data.length > 0 && (
        <div className="hidden">
          <div className="flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              value={chatSearch}
              onChange={(e) => setChatSearch(e.target.value)}
              placeholder="Search your chats"
              aria-label="Search conversations"
              className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-muted-foreground"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto">
            <button
              type="button"
              onClick={() => setSelectedFolder(null)}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1.5 text-xs",
                selectedFolder === null ? "border-foreground/40 bg-muted" : "border-border",
              )}
            >
              All chats
            </button>
            <button
              type="button"
              onClick={() => setSelectedFolder("Unfiled")}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1.5 text-xs",
                selectedFolder === "Unfiled" ? "border-foreground/40 bg-muted" : "border-border",
              )}
            >
              Unfiled
            </button>
            {chatFolders.map((folder) => (
              <span
                key={folder}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-1",
                  selectedFolder === folder ? "border-foreground/40 bg-muted" : "border-border",
                )}
              >
                <button type="button" onClick={() => setSelectedFolder(folder)} className="text-xs">
                  {folder}
                </button>
                <button
                  type="button"
                  onClick={() => manageChatFolder(folder)}
                  aria-label={`Manage ${folder} folder`}
                  title="Rename or delete folder"
                  className="text-muted-foreground hover:text-foreground"
                >
                  <Pencil className="h-3 w-3" />
                </button>
              </span>
            ))}
            <button
              type="button"
              onClick={createChatFolder}
              className="shrink-0 rounded-full border border-border px-3 py-1.5 text-xs"
            >
              <FolderPlus className="mr-1 inline h-3 w-3" />
              New folder
            </button>
          </div>
          <div className="flex gap-2 overflow-x-auto">
            {visibleThreads.slice(0, 12).map((t) => (
              <div
                key={t.id}
                className={cn(
                  "flex max-w-[190px] shrink-0 items-center rounded-full border border-border px-3 py-1.5 text-xs",
                  t.id === threadId && "bg-muted border-foreground/30",
                )}
              >
                <Link to="/ai/$threadId" params={{ threadId: t.id }} className="truncate">
                  {t.title}
                </Link>
                <button
                  type="button"
                  onClick={() => togglePinnedThread(t.id)}
                  aria-label={
                    pinnedThreadIds.includes(t.id) ? "Unpin chat " + t.title : "Pin chat " + t.title
                  }
                  title={pinnedThreadIds.includes(t.id) ? "Unpin conversation" : "Pin conversation"}
                  className={cn(
                    "ml-1 shrink-0",
                    pinnedThreadIds.includes(t.id) ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  <Pin className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => moveChatToFolder(t.id)}
                  aria-label={"Organize chat " + t.title}
                  title="Move to folder"
                  className="ml-1 shrink-0 text-muted-foreground hover:text-foreground"
                >
                  <Folder className="h-3 w-3" />
                </button>
                <button
                  onClick={() => remove(t.id)}
                  aria-label={"Delete chat " + t.title}
                  className="ml-2 shrink-0 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
            {!visibleThreads.length && (
              <p className="py-2 text-xs text-muted-foreground">No chats match your search.</p>
            )}
          </div>
        </div>
      )}
      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-[248px] shrink-0 flex-col border-r border-border/70 bg-muted/20 p-3 md:flex">
          <Button
            asChild
            variant="outline"
            className="mb-4 h-10 justify-start rounded-xl border-border bg-background"
          >
            <Link to="/ai">
              <Plus className="mr-2 h-4 w-4" /> New chat
            </Link>
          </Button>
          <div className="mb-3 flex h-9 items-center gap-2 rounded-lg border border-border bg-background px-2">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <input
              value={chatSearch}
              onChange={(e) => setChatSearch(e.target.value)}
              placeholder="Search chats"
              className="min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-muted-foreground"
            />
          </div>
          <div className="mb-3 space-y-1">
            <button
              type="button"
              onClick={() => setSelectedFolder(null)}
              className={cn(
                "flex w-full items-center justify-between rounded-lg px-2 py-2 text-xs",
                selectedFolder === null ? "bg-muted font-medium" : "hover:bg-muted",
              )}
            >
              All conversations <span>{threads.data?.length ?? 0}</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedFolder("Unfiled")}
              className={cn(
                "flex w-full items-center justify-between rounded-lg px-2 py-2 text-xs",
                selectedFolder === "Unfiled" ? "bg-muted font-medium" : "hover:bg-muted",
              )}
            >
              Unfiled <span>{(threads.data ?? []).filter((t) => !threadFolders[t.id]).length}</span>
            </button>
            {chatFolders.map((folder) => (
              <div
                key={folder}
                className={cn(
                  "flex items-center gap-1 rounded-lg px-2 py-1",
                  selectedFolder === folder ? "bg-muted font-medium" : "hover:bg-muted",
                )}
              >
                <button
                  type="button"
                  onClick={() => setSelectedFolder(folder)}
                  className="flex min-w-0 flex-1 items-center gap-2 py-1 text-xs"
                >
                  <Folder className="h-3.5 w-3.5 shrink-0" />
                  <span className="min-w-0 flex-1 truncate text-left">{folder}</span>
                  <span>
                    {(threads.data ?? []).filter((t) => threadFolders[t.id] === folder).length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => manageChatFolder(folder)}
                  aria-label={`Manage ${folder} folder`}
                  title="Rename or delete folder"
                  className="rounded p-1 text-muted-foreground hover:text-foreground"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={createChatFolder}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <FolderPlus className="h-3.5 w-3.5" />
              Create folder
            </button>
          </div>
          <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {selectedFolder ?? "Recent chats"}
          </p>
          <div className="min-h-0 flex-1 space-y-1 overflow-y-auto">
            {visibleThreads.map((t) => (
              <div
                key={t.id}
                className={cn(
                  "group flex items-center gap-1 rounded-lg px-2 py-2 text-sm hover:bg-muted",
                  t.id === threadId && "bg-muted",
                )}
              >
                <Link
                  to="/ai/$threadId"
                  params={{ threadId: t.id }}
                  className="min-w-0 flex-1 truncate"
                >
                  {t.title}
                </Link>
                <button
                  type="button"
                  onClick={() => togglePinnedThread(t.id)}
                  aria-label={
                    pinnedThreadIds.includes(t.id) ? `Unpin chat ${t.title}` : `Pin chat ${t.title}`
                  }
                  title={pinnedThreadIds.includes(t.id) ? "Unpin conversation" : "Pin conversation"}
                  className={cn(
                    "rounded p-1",
                    pinnedThreadIds.includes(t.id)
                      ? "text-foreground"
                      : "text-muted-foreground opacity-0 group-hover:opacity-100",
                  )}
                >
                  <Pin className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveChatToFolder(t.id)}
                  aria-label={`Organize chat ${t.title}`}
                  title="Move to folder"
                  className="rounded p-1 text-muted-foreground opacity-0 hover:text-foreground group-hover:opacity-100"
                >
                  <Folder className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => remove(t.id)}
                  aria-label={`Delete chat ${t.title}`}
                  className="rounded p-1 text-muted-foreground opacity-0 hover:text-destructive group-hover:opacity-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            {!threads.data?.length && (
              <p className="px-2 py-3 text-xs text-muted-foreground">
                Your conversations will appear here.
              </p>
            )}
            {!!threads.data?.length && !visibleThreads.length && (
              <p className="px-2 py-3 text-xs text-muted-foreground">No chats match your search.</p>
            )}
          </div>
          <div className="border-t border-border/70 pt-3 text-[11px] text-muted-foreground">
            ATFUN AI · AI can make mistakes
          </div>
        </aside>

        <main className="flex min-w-0 flex-1 flex-col text-foreground">
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-[230px] pt-6">
            <div className="mx-auto flex min-h-full w-full max-w-[760px] flex-col">
              {!threadId && !pending && (
                <div className="my-auto flex flex-col items-center justify-center py-12 text-center">
                  <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
                    <Bot className="h-7 w-7" />
                  </div>
                </div>
              )}

              {threadId && messages.isLoading && (
                <div className="space-y-5 py-6">
                  <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
                  <div className="h-16 w-full animate-pulse rounded-xl bg-muted" />
                </div>
              )}
              {threadId && !messages.isLoading && (messages.data?.length ?? 0) > 0 && (
                <div className="mb-5 flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2">
                  <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <input
                    value={messageSearch}
                    onChange={(event) => setMessageSearch(event.target.value)}
                    placeholder="Search messages in this conversation"
                    aria-label="Search messages in this conversation"
                    className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-foreground outline-none placeholder:text-muted-foreground"
                  />
                  {messageSearch.trim() && (
                    <>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {matchingMessages.length}{" "}
                        {matchingMessages.length === 1 ? "match" : "matches"}
                      </span>
                      <button
                        type="button"
                        onClick={() => setMessageSearch("")}
                        className="shrink-0 rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-muted"
                      >
                        Clear
                      </button>
                    </>
                  )}
                </div>
              )}
              <div className="space-y-8">
                {matchingMessages.map((m) => (
                  <article
                    key={m.id}
                    className={cn("flex gap-3", m.role === "user" && "justify-end")}
                  >
                    {m.role === "assistant" && (
                      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-foreground text-background">
                        <Bot className="h-4 w-4" />
                      </div>
                    )}
                    <div
                      className={cn(
                        "min-w-0",
                        m.role === "user"
                          ? "w-fit max-w-[94%] rounded-2xl bg-blue-700 px-4 py-2 text-white shadow-sm"
                          : "max-w-full flex-1",
                      )}
                    >
                      {m.role === "assistant" ? (
                        <FormattedMessage content={m.content} />
                      ) : (
                        <div>
                          <p className="whitespace-pre-wrap text-[15px] font-semibold leading-7 text-foreground">
                            {messageContentParts(m.content).text}
                          </p>
                          {messageContentParts(m.content).files.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {messageContentParts(m.content)
                                .files.filter((file) => file.kind !== "video-frame")
                                .map((file, index) => (
                                  <span
                                    key={`${file.name}-${index}`}
                                    className="inline-flex max-w-[190px] items-center gap-1.5 rounded-lg border border-border/70 bg-background/60 px-2 py-1 text-[10px] text-muted-foreground"
                                  >
                                    {file.kind === "image" ? (
                                      <ImagePlus className="h-3 w-3" />
                                    ) : file.kind === "video" ? (
                                      <Video className="h-3 w-3" />
                                    ) : (
                                      <FileText className="h-3 w-3" />
                                    )}
                                    <span className="truncate font-semibold">{file.name}</span>
                                  </span>
                                ))}
                            </div>
                          )}
                          <div className="mt-1 flex justify-end">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-7 rounded-lg px-2 text-[11px]"
                              disabled={!!pending || regenerating}
                              onClick={() => {
                                setEditingMessageId(m.id);
                                setText(m.content);
                                inputRef.current?.focus();
                              }}
                            >
                              Edit
                            </Button>
                          </div>
                        </div>
                      )}
                      {m.role === "assistant" && (
                        <div className="mt-3 flex flex-nowrap items-center gap-1 overflow-x-auto pb-1">
                          {m.id === lastAssistantId && threadId && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-9 shrink-0 rounded-lg border border-blue-500/40 bg-blue-600/15 px-2 text-xs font-semibold text-blue-500 hover:bg-blue-600/25 hover:text-blue-400"
                              disabled={regenerating || !!pending}
                              onClick={regenerateLastAnswer}
                            >
                              <span
                                className={cn("mr-1 inline-flex", regenerating && "animate-spin")}
                              >
                                ↻
                              </span>
                              {regenerating ? "Regenerating…" : "Regenerate"}
                            </Button>
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-8 rounded-lg px-2 text-xs"
                            onClick={() => toggleReadAloud(m)}
                          >
                            {speakingMessageId === m.id ? (
                              <>
                                <Pause className="mr-1 h-3.5 w-3.5" /> Stop
                              </>
                            ) : (
                              <>
                                <Volume2 className="mr-1 h-3.5 w-3.5" /> Read aloud
                              </>
                            )}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-8 rounded-lg px-2 text-xs"
                            onClick={async () => {
                              const shareText = m.content + "\n\n— ATFUN AI";
                              try {
                                if (navigator.share) {
                                  await navigator.share({
                                    title: "ATFUN AI answer",
                                    text: shareText,
                                  });
                                } else {
                                  await navigator.clipboard.writeText(shareText);
                                  toast.success("Answer copied. You can paste it into any app.");
                                }
                              } catch (shareError) {
                                if (shareError instanceof Error && shareError.name === "AbortError")
                                  return;
                                try {
                                  await navigator.clipboard.writeText(shareText);
                                  toast.success("Answer copied. You can paste it into any app.");
                                } catch {
                                  toast.error("Couldn't share this answer.");
                                }
                              }
                            }}
                          >
                            <Share2 className="mr-1 h-3.5 w-3.5" /> Share
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 rounded-lg px-2 text-xs"
                            onClick={() =>
                              navigator.clipboard
                                .writeText(m.content)
                                .then(() => toast.success("Copied"))
                                .catch(() => toast.error("Couldn't copy"))
                            }
                          >
                            <Copy className="mr-1 h-3.5 w-3.5" /> Copy
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-9 shrink-0 rounded-lg border border-blue-500/40 bg-blue-600/15 px-2 text-xs font-semibold text-blue-500 hover:bg-blue-600/25 hover:text-blue-400"
                            onClick={() => {
                              const file = new Blob([m.content + "\n\n— ATFUN AI"], {
                                type: "text/plain;charset=utf-8",
                              });
                              const url = URL.createObjectURL(file);
                              const link = document.createElement("a");
                              link.href = url;
                              link.download = "atfun-ai-answer.txt";
                              document.body.appendChild(link);
                              link.click();
                              link.remove();
                              URL.revokeObjectURL(url);
                              toast.success("Answer exported");
                            }}
                          >
                            <Download className="mr-1 h-3.5 w-3.5" /> Export
                          </Button>
                          {captionsIn(m.content)
                            .slice(0, 4)
                            .map((caption, i) => (
                              <Button
                                key={i}
                                asChild
                                variant="ghost"
                                size="sm"
                                className="h-8 rounded-lg px-2 text-xs"
                              >
                                <Link
                                  to="/new"
                                  search={{
                                    caption: caption
                                      .replace(/\*\*/g, "")
                                      .replace(/^["“]|["”]$/g, ""),
                                  }}
                                >
                                  <ImagePlus className="mr-1 h-3.5 w-3.5" /> Use caption {i + 1}
                                </Link>
                              </Button>
                            ))}
                        </div>
                      )}
                    </div>
                  </article>
                ))}
                {messageSearch.trim() && matchingMessages.length === 0 && (
                  <div className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
                    No messages contain “{messageSearch.trim()}”.
                  </div>
                )}
              </div>
              {pending && (
                <div className="mt-8 flex items-center gap-3 text-sm font-semibold text-foreground">
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-foreground text-background">
                    <Bot className="h-4 w-4" />
                  </div>
                  <span className="animate-pulse font-semibold text-foreground">
                    ATFUN AI is thinking…
                  </span>
                </div>
              )}
              {error && (
                <p
                  role="alert"
                  className="mt-6 rounded-xl border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"
                >
                  {error}
                </p>
              )}
              <div ref={endRef} />
            </div>
          </div>

          <div className="fixed inset-x-0 bottom-0 z-40 shrink-0 border-t border-blue-800 bg-blue-700 px-3 pb-[calc(8px+env(safe-area-inset-bottom))] pt-2 text-white shadow-[0_-8px_24px_rgba(0,0,0,0.12)] sm:px-5">
            {editingMessageId && (
              <div className="mx-auto mb-2 flex w-full max-w-[760px] items-center justify-between rounded-lg border border-border bg-muted/60 px-3 py-2 text-xs">
                <span className="font-medium">
                  Editing previous message — sending will replace the later conversation.
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2"
                  onClick={() => {
                    setEditingMessageId(null);
                    setText("");
                  }}
                >
                  Cancel
                </Button>
              </div>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submit();
              }}
              className="mx-auto w-full max-w-[760px]"
            >
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*,video/*"
                multiple
                className="hidden"
                onChange={(event) => {
                  addAttachments(event.target.files);
                  event.target.value = "";
                }}
              />
              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={(event) => {
                  addAttachments(event.target.files);
                  event.target.value = "";
                }}
              />
              {attachments.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-2">
                  {attachments.map((file, index) => (
                    <span
                      key={`${file.name}-${index}`}
                      className="inline-flex max-w-full items-center gap-2 rounded-xl border border-border bg-muted/60 px-2.5 py-1.5 text-xs"
                    >
                      {file.type.startsWith("image/") ? (
                        <ImagePlus className="h-3.5 w-3.5 shrink-0" />
                      ) : file.type.startsWith("video/") ? (
                        <Video className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <FileText className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span className="max-w-[150px] truncate">{file.name}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setAttachments((current) => current.filter((_, i) => i !== index))
                        }
                        aria-label={`Remove ${file.name}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <div className="flex items-end gap-2 rounded-[24px] border border-white/40 bg-white px-3 py-2 text-black shadow-sm focus-within:border-white">
                <div className="relative mb-0.5 shrink-0">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-11 w-11 rounded-full text-black hover:bg-black/10"
                    aria-label="Add attachments"
                    title="Add photos, videos or files"
                    onClick={() => setAttachMenuOpen((open) => !open)}
                    disabled={!!pending}
                  >
                    <Plus className="h-7 w-7 stroke-[3.5]" />
                  </Button>
                  {attachMenuOpen && (
                    <div className="absolute bottom-12 left-0 z-30 min-w-[190px] rounded-xl border border-border bg-card p-1.5 shadow-xl">
                      <button
                        type="button"
                        onClick={() => {
                          setAttachMenuOpen(false);
                          photoInputRef.current?.click();
                        }}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-foreground hover:bg-muted"
                      >
                        <ImagePlus className="h-4 w-4" />
                        Photos and videos
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAttachMenuOpen(false);
                          fileInputRef.current?.click();
                        }}
                        className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm hover:bg-muted"
                      >
                        <Paperclip className="h-4 w-4" />
                        Upload files
                      </button>
                    </div>
                  )}
                </div>
                <textarea
                  ref={inputRef}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      submit();
                    }
                  }}
                  placeholder="Message ATFUN AI"
                  rows={1}
                  maxLength={4000}
                  className="max-h-36 min-h-10 flex-1 resize-y bg-transparent px-2 py-2.5 text-sm font-extrabold leading-6 text-black outline-none placeholder:font-bold placeholder:text-gray-500"
                />
                <Button
                  type="button"
                  variant={listening ? "destructive" : "ghost"}
                  size="icon"
                  className="mb-0.5 h-11 w-11 shrink-0 rounded-full text-black hover:bg-black/10"
                  onClick={toggleVoiceInput}
                  aria-label={listening ? "Stop voice input" : "Start voice input"}
                  title={listening ? "Stop recording" : "Speak your message"}
                  disabled={!!pending}
                >
                  {listening ? (
                    <Square className="h-3.5 w-3.5" />
                  ) : (
                    <Mic className="h-6 w-6 stroke-[3]" />
                  )}
                </Button>
                <Button
                  type="submit"
                  size="icon"
                  className="mb-0.5 h-9 w-9 shrink-0 rounded-full"
                  disabled={(!text.trim() && !attachments.length) || !!pending}
                  aria-label="Send message"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
              <p className="mt-2 text-center text-[10px] font-bold text-muted-foreground">
                ATFUN AI can make mistakes. Check important information.
              </p>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}
