import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import {
  Send,
  Paperclip,
  FileText,
  X,
  Mic,
  Square,
  CheckCheck,
  Reply,
  Pencil,
  Trash2,
  Pin,
  PinOff,
  Forward,
  Timer,
  Search,
  PhoneCall,
  ArrowLeft,
  ChevronDown,
  Camera,
  Smile,
  MoreVertical,
  Copy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { type Profile } from "@/lib/atfun";
import { UserAvatar } from "@/components/UserAvatar";
import { cn } from "@/lib/utils";
import { VoiceNotePlayer } from "@/components/VoiceNotePlayer";
import { ScheduledMessagesPanel } from "@/components/ScheduledMessagesPanel";

export const Route = createFileRoute("/_authenticated/chat/$userId")({
  head: () => ({
    meta: [
      { title: "Chat — ATFUN" },
      { name: "description", content: "Direct message on ATFUN." },
      { property: "og:title", content: "Chat — ATFUN" },
      { property: "og:description", content: "Direct message on ATFUN." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Chat,
});

type Msg = {
  id: string;
  sender_id: string;
  recipient_id: string;
  body: string;
  created_at: string;
  delivered_at: string | null;
  read_at: string | null;
  reply_to_id: string | null;
  expires_at: string | null;
};
type MessageReaction = {
  message_id: string;
  user_id: string;
  emoji: string;
};
type DirectMessageAttachment = {
  id: string;
  message_id: string;
  sender_id: string;
  recipient_id: string;
  storage_path: string;
  file_name: string;
  mime_type: string;
  file_size: number;
  signedUrl?: string | null;
};
const pendingAttachmentSchemaClient = supabase as any;

function Chat() {
  const { userId: otherId } = Route.useParams();
  const { userId } = Route.useRouteContext();
  const qc = useQueryClient();
  const draftStorageKey = `atfun-draft:dm:${userId}:${otherId}`;
  const [body, setBody] = useState(() => {
    if (typeof window === "undefined") return "";
    try {
      return window.localStorage.getItem(draftStorageKey) ?? "";
    } catch {
      return "";
    }
  });
  useEffect(() => {
    try {
      if (body.trim()) window.localStorage.setItem(draftStorageKey, body);
      else window.localStorage.removeItem(draftStorageKey);
    } catch {
      // Draft saving is best-effort when browser storage is unavailable.
    }
  }, [body, draftStorageKey]);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [replyTo, setReplyTo] = useState<Msg | null>(null);
  const [openMessageMenuId, setOpenMessageMenuId] = useState<string | null>(null);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [disappearingEnabled, setDisappearingEnabled] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [messageSearch, setMessageSearch] = useState("");
  const [recording, setRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const recorder = useRef<MediaRecorder | null>(null);
  const recordingStream = useRef<MediaStream | null>(null);
  const recordingTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const typingChannel = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const typingStopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingExpiryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTypingSent = useRef(0);
  const [otherTyping, setOtherTyping] = useState(false);
  const attachmentInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const [sending, setSending] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const key = ["chat", userId, otherId];
  const other = useQuery({
    queryKey: ["profile-id", otherId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", otherId)
        .maybeSingle();
      if (error) throw error;
      return data as Profile | null;
    },
  });
  const attachments = useQuery<DirectMessageAttachment[]>({
    queryKey: ["direct-message-attachments", userId, otherId],
    enabled: otherId !== userId,
    queryFn: async () => {
      const { data, error } = await pendingAttachmentSchemaClient
        .from("direct_message_attachments")
        .select("id,message_id,sender_id,recipient_id,storage_path,file_name,mime_type,file_size")
        .or(
          `and(sender_id.eq.${userId},recipient_id.eq.${otherId}),and(sender_id.eq.${otherId},recipient_id.eq.${userId})`,
        );
      if (error) throw error;
      const rows = (data ?? []) as DirectMessageAttachment[];
      if (!rows.length) return [];
      const { data: signed, error: signedError } = await supabase.storage
        .from("media")
        .createSignedUrls(
          rows.map((row) => row.storage_path),
          60 * 60,
        );
      if (signedError) throw signedError;
      return rows.map((row, index) => ({ ...row, signedUrl: signed?.[index]?.signedUrl ?? null }));
    },
    // Signed media URLs expire after one hour; refresh before they become stale
    // so long-running conversations do not leave attachments permanently broken.
    staleTime: 45 * 60 * 1000,
    refetchInterval: 50 * 60 * 1000,
  });
  const msgs = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .or(
          `and(sender_id.eq.${userId},recipient_id.eq.${otherId}),and(sender_id.eq.${otherId},recipient_id.eq.${userId})`,
        )
        .order("created_at");
      if (error) throw error;
      return (data ?? []) as Msg[];
    },
  });

  const normalizedSearch = messageSearch.trim().toLocaleLowerCase();
  const filteredMessages = (msgs.data ?? []).filter(
    (message) => !normalizedSearch || message.body.toLocaleLowerCase().includes(normalizedSearch),
  );

  const pins = useQuery<{ message_id: string; user_id: string }[]>({
    queryKey: ["message-pins", userId, otherId],
    enabled: otherId !== userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("message_pins")
        .select("message_id,user_id")
        .eq("user_id", userId);
      if (error) throw error;
      return data ?? [];
    },
  });

  const reactions = useQuery<MessageReaction[]>({
    queryKey: [
      "message-reactions",
      userId,
      otherId,
      msgs.data?.map((message) => message.id).join(","),
    ],
    enabled: Boolean(msgs.data?.length),
    queryFn: async () => {
      const ids = (msgs.data ?? []).map((message) => message.id);
      if (!ids.length) return [];
      const { data, error } = await supabase
        .from("message_reactions")
        .select("message_id,user_id,emoji")
        .in("message_id", ids);
      if (error) throw error;
      return (data ?? []) as MessageReaction[];
    },
  });

  useEffect(
    () => () => {
      if (recordingTimer.current) clearInterval(recordingTimer.current);
      recorder.current?.stream.getTracks().forEach((track) => track.stop());
      recordingStream.current?.getTracks().forEach((track) => track.stop());
    },
    [],
  );

  useEffect(() => {
    const channel = supabase
      .channel(`chat-${[userId, otherId].sort().join("-")}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "direct_message_attachments" },
        () => {
          void qc.invalidateQueries({ queryKey: ["direct-message-attachments", userId, otherId] });
        },
      )
      .on("postgres_changes", { event: "*", schema: "public", table: "message_reactions" }, () => {
        void qc.invalidateQueries({ queryKey: ["message-reactions", userId, otherId] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "message_pins" }, () => {
        void qc.invalidateQueries({ queryKey: ["message-pins", userId, otherId] });
      })
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        if (!payload?.userId || payload.userId === userId || payload.userId !== otherId) return;
        if (typingExpiryTimer.current) clearTimeout(typingExpiryTimer.current);
        setOtherTyping(Boolean(payload.isTyping));
        if (payload.isTyping) {
          typingExpiryTimer.current = setTimeout(() => setOtherTyping(false), 2400);
        }
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, (payload) => {
        if (payload.eventType === "DELETE") {
          const deletedId = (payload.old as { id?: string })?.id;
          if (deletedId)
            qc.setQueryData<Msg[]>(key, (old = []) =>
              old.filter((message) => message.id !== deletedId),
            );
          return;
        }
        const m = payload.new as Msg;
        const relevant =
          (m.sender_id === otherId && m.recipient_id === userId) ||
          (m.sender_id === userId && m.recipient_id === otherId);
        if (!relevant) return;
        qc.setQueryData<Msg[]>(key, (old = []) =>
          old.some((x) => x.id === m.id)
            ? old.map((message) => (message.id === m.id ? { ...message, ...m } : message))
            : [...old, m],
        );
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") typingChannel.current = channel;
      });
    return () => {
      typingChannel.current = null;
      if (typingStopTimer.current) clearTimeout(typingStopTimer.current);
      if (typingExpiryTimer.current) clearTimeout(typingExpiryTimer.current);
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, otherId]);

  useEffect(() => {
    const incomingUnread = (msgs.data ?? []).filter(
      (message) => message.recipient_id === userId && !message.read_at,
    );
    if (!incomingUnread.length) return;
    const now = new Date().toISOString();
    void supabase
      .from("messages")
      .update({ delivered_at: now, read_at: now })
      .in(
        "id",
        incomingUnread.map((message) => message.id),
      )
      .eq("recipient_id", userId)
      .is("read_at", null)
      .then(({ error }) => {
        if (error) toast.error("Could not update message read receipts.");
      });
  }, [msgs.data, userId]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs.data?.length]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = body.trim();
    const file = selectedFile;
    if ((!text && !file) || sending || otherId === userId) return;
    setSending(true);
    if (editingMessageId) {
      try {
        const { error } = await supabase
          .from("messages")
          .update({ body: text })
          .eq("id", editingMessageId)
          .eq("sender_id", userId);
        if (error) throw error;
        setEditingMessageId(null);
        setBody("");
        void qc.invalidateQueries({ queryKey: key });
        void qc.invalidateQueries({ queryKey: ["inbox"] });
        toast.success("Message updated.");
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Message could not be updated.");
      } finally {
        setSending(false);
      }
      return;
    }
    let uploadedPath: string | null = null;
    let createdMessageId: string | null = null;
    try {
      const allowed = new Set([
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif",
        "video/mp4",
        "video/webm",
        "video/quicktime",
        "audio/mpeg",
        "audio/wav",
        "audio/ogg",
        "audio/webm",
        "audio/mp4",
        "application/pdf",
      ]);
      const normalizedFileType = file?.type.split(";")[0] ?? file?.type ?? "";
      if (file && !allowed.has(normalizedFileType))
        throw new Error("Choose an image, video, audio file or PDF.");
      if (
        file &&
        !file.type.startsWith("image/") &&
        !file.type.startsWith("video/") &&
        file.size > 20 * 1024 * 1024
      )
        throw new Error("Audio and document attachments must be 20 MB or smaller.");
      const { data, error } = await supabase
        .from("messages")
        .insert({
          sender_id: userId,
          recipient_id: otherId,
          body: text || (file ? "Shared an attachment" : ""),
          reply_to_id: replyTo?.id ?? null,
          expires_at: disappearingEnabled
            ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
            : null,
        })
        .select()
        .single();
      if (error) throw error;
      createdMessageId = data.id;
      if (file) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100) || "attachment";
        uploadedPath = `${userId}/dm/${crypto.randomUUID()}-${safeName}`;
        const { error: uploadError } = await supabase.storage
          .from("media")
          .upload(uploadedPath, file, { contentType: file.type, upsert: false });
        if (uploadError) throw uploadError;
        const { error: attachmentError } = await pendingAttachmentSchemaClient
          .from("direct_message_attachments")
          .insert({
            message_id: data.id,
            sender_id: userId,
            recipient_id: otherId,
            storage_path: uploadedPath,
            file_name: file.name.slice(0, 180),
            mime_type: normalizedFileType,
            file_size: file.size,
          });
        if (attachmentError) throw attachmentError;
      }
      setBody("");
      setReplyTo(null);
      setDisappearingEnabled(false);
      if (typingStopTimer.current) clearTimeout(typingStopTimer.current);
      publishTyping(false);
      setSelectedFile(null);
      if (attachmentInput.current) attachmentInput.current.value = "";
      qc.setQueryData<Msg[]>(key, (old = []) =>
        old.some((x) => x.id === data.id) ? old : [...old, data as Msg],
      );
      void qc.invalidateQueries({ queryKey: ["inbox"] });
      void qc.invalidateQueries({ queryKey: ["direct-message-attachments", userId, otherId] });
    } catch (error) {
      if (uploadedPath) await supabase.storage.from("media").remove([uploadedPath]);
      if (createdMessageId)
        await supabase.from("messages").delete().eq("id", createdMessageId).eq("sender_id", userId);
      const e = error as { code?: string; message?: string };
      toast.error(
        e.code === "42501"
          ? "You can't message this person."
          : e.message || "Message could not be sent.",
      );
    } finally {
      setSending(false);
    }
  }

  async function toggleReaction(messageId: string, emoji: string) {
    const existing = (reactions.data ?? []).find(
      (reaction) => reaction.message_id === messageId && reaction.user_id === userId,
    );
    if (existing?.emoji === emoji) {
      const { error } = await supabase
        .from("message_reactions")
        .delete()
        .eq("message_id", messageId)
        .eq("user_id", userId);
      if (error) {
        toast.error("Reaction could not be removed.");
        return;
      }
    } else {
      if (existing) {
        const { error: removeError } = await supabase
          .from("message_reactions")
          .delete()
          .eq("message_id", messageId)
          .eq("user_id", userId);
        if (removeError) {
          toast.error("Reaction could not be changed.");
          return;
        }
      }
      const { error } = await supabase
        .from("message_reactions")
        .insert({ message_id: messageId, user_id: userId, emoji });
      if (error) {
        toast.error("Reaction could not be saved.");
        return;
      }
    }
    void qc.invalidateQueries({ queryKey: ["message-reactions", userId, otherId] });
  }

  async function togglePin(messageId: string) {
    const pinned = (pins.data ?? []).some((pin) => pin.message_id === messageId);
    const result = pinned
      ? await supabase
          .from("message_pins")
          .delete()
          .eq("message_id", messageId)
          .eq("user_id", userId)
      : await supabase.from("message_pins").insert({ message_id: messageId, user_id: userId });
    if (result.error) {
      toast.error(pinned ? "Message could not be unpinned." : "Message could not be pinned.");
      return;
    }
    void qc.invalidateQueries({ queryKey: ["message-pins", userId, otherId] });
  }

  async function forwardMessage(message: Msg) {
    const rawUsername = window.prompt("Enter the ATFUN username to forward this message to:");
    if (!rawUsername?.trim()) return;
    const username = rawUsername.trim().replace(/^@/, "");
    const { data: recipient, error: profileError } = await supabase
      .from("profiles")
      .select("id,username")
      .ilike("username", username)
      .maybeSingle();
    if (profileError || !recipient) {
      toast.error("That ATFUN username could not be found.");
      return;
    }
    if (recipient.id === userId) {
      toast.error("You cannot forward a message to yourself.");
      return;
    }
    const { error } = await supabase.from("messages").insert({
      sender_id: userId,
      recipient_id: recipient.id,
      body: `Forwarded message:\n${message.body}`,
    });
    if (error) {
      toast.error("Message could not be forwarded.");
      return;
    }
    toast.success(`Message forwarded to @${recipient.username}.`);
  }

  async function deleteMessage(messageId: string) {
    const messageFiles = (attachments.data ?? [])
      .filter(
        (attachment) => attachment.message_id === messageId && attachment.sender_id === userId,
      )
      .map((attachment) => attachment.storage_path);
    if (messageFiles.length) {
      const { error: storageError } = await supabase.storage.from("media").remove(messageFiles);
      if (storageError) {
        toast.error("Message attachments could not be removed.");
        return;
      }
    }
    const { error } = await supabase
      .from("messages")
      .delete()
      .eq("id", messageId)
      .eq("sender_id", userId);
    if (error) {
      toast.error("Message could not be deleted.");
      return;
    }
    qc.setQueryData<Msg[]>(key, (old = []) => old.filter((message) => message.id !== messageId));
    void qc.invalidateQueries({ queryKey: ["inbox"] });
    toast.success("Message deleted.");
  }

  function beginEdit(message: Msg) {
    setReplyTo(null);
    setEditingMessageId(message.id);
    setBody(message.body);
    setSelectedFile(null);
  }

  function beginReply(message: Msg) {
    setEditingMessageId(null);
    setBody("");
    setReplyTo(message);
  }

  function publishTyping(isTyping: boolean) {
    const channel = typingChannel.current;
    if (!channel) return;
    const now = Date.now();
    if (isTyping && now - lastTypingSent.current < 700) return;
    lastTypingSent.current = now;
    void channel.send({ type: "broadcast", event: "typing", payload: { userId, isTyping } });
  }

  function handleBodyChange(value: string) {
    setBody(value);
    if (value.trim()) {
      publishTyping(true);
      if (typingStopTimer.current) clearTimeout(typingStopTimer.current);
      typingStopTimer.current = setTimeout(() => publishTyping(false), 1800);
    } else {
      if (typingStopTimer.current) clearTimeout(typingStopTimer.current);
      publishTyping(false);
    }
  }

  async function startVoiceRecording() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      toast.error("Voice recording is not supported by this browser.");
      return;
    }
    if (sending || selectedFile) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordingStream.current = stream;
      const preferred = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"].find((type) =>
        MediaRecorder.isTypeSupported(type),
      );
      const activeRecorder = new MediaRecorder(
        stream,
        preferred ? { mimeType: preferred } : undefined,
      );
      const chunks: BlobPart[] = [];
      activeRecorder.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data);
      };
      activeRecorder.onerror = () => {
        if (recordingTimer.current) clearInterval(recordingTimer.current);
        recordingTimer.current = null;
        toast.error("Voice recording failed.");
        stream.getTracks().forEach((track) => track.stop());
        recordingStream.current = null;
        recorder.current = null;
        setRecording(false);
      };
      activeRecorder.onstop = () => {
        const mime = (activeRecorder.mimeType || "audio/webm").split(";")[0] ?? "audio/webm";
        const blob = new Blob(chunks, { type: mime });
        if (blob.size > 20 * 1024 * 1024) {
          toast.error("Voice notes must be 20 MB or smaller. Please record a shorter note.");
        } else if (blob.size) {
          const extension = mime === "audio/mp4" ? "m4a" : "webm";
          setSelectedFile(
            new File([blob], `voice-note-${Date.now()}.${extension}`, { type: mime }),
          );
          toast.success("Voice note ready to send.");
        }
        stream.getTracks().forEach((track) => track.stop());
        recordingStream.current = null;
        recorder.current = null;
      };
      recorder.current = activeRecorder;
      activeRecorder.start(250);
      setRecordingSeconds(0);
      setRecording(true);
      recordingTimer.current = setInterval(() => setRecordingSeconds((value) => value + 1), 1000);
    } catch (error) {
      toast.error(
        error instanceof Error && error.name === "NotAllowedError"
          ? "Allow microphone access to record a voice note."
          : "Could not start voice recording.",
      );
    }
  }

  function stopVoiceRecording() {
    if (recordingTimer.current) clearInterval(recordingTimer.current);
    recordingTimer.current = null;
    setRecording(false);
    if (recorder.current?.state === "recording") recorder.current.stop();
  }

  if (other.isError || msgs.isError)
    return (
      <div role="alert" className="space-y-3 py-10 text-center">
        <p>This conversation couldn’t load.</p>
        <Button
          variant="outline"
          onClick={() => {
            void other.refetch();
            void msgs.refetch();
          }}
        >
          Try again
        </Button>
      </div>
    );

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-black text-white">
      <header className="fixed inset-x-0 top-0 z-[1400] flex h-[calc(68px+env(safe-area-inset-top))] items-end bg-[#f0f0f0] px-3 pb-2 pt-[env(safe-area-inset-top)] text-slate-950 shadow-sm dark:bg-[#171717] dark:text-white">
        <div className="mx-auto flex h-14 w-full max-w-[720px] items-center gap-3">
          <Link
            to="/inbox"
            aria-label="Back to messages"
            className="grid h-10 w-10 shrink-0 place-items-center"
          >
            <ArrowLeft className="h-7 w-7" strokeWidth={2.5} />
          </Link>
          {other.data && (
            <Link
              to="/u/$username"
              params={{ username: other.data.username }}
              className="flex min-w-0 flex-1 items-center gap-3"
            >
              <UserAvatar profile={other.data} size={72} ring />
              <span className="truncate text-lg font-extrabold">
                {other.data.display_name || other.data.username}
              </span>
            </Link>
          )}
          <Link
            to="/calls"
            aria-label="Open calls"
            className="grid h-10 w-10 shrink-0 place-items-center"
          >
            <PhoneCall className="h-6 w-6" strokeWidth={2.8} />
          </Link>
          <button
            type="button"
            aria-label="Call options"
            className="grid h-8 w-6 shrink-0 place-items-center"
          >
            <ChevronDown className="h-5 w-5" fill="currentColor" />
          </button>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label="Chat options"
            onClick={() => setShowGallery((value) => !value)}
          >
            <span className="text-2xl leading-none">⋮</span>
          </Button>
        </div>
      </header>
      <main className="absolute inset-x-0 top-[calc(68px+env(safe-area-inset-top))] bottom-[calc(104px+env(safe-area-inset-bottom))] overflow-y-auto overscroll-contain bg-black px-3">
        <ScheduledMessagesPanel senderId={userId} recipientId={otherId} />
        {showGallery && (
          <section className="max-h-64 space-y-2 overflow-y-auto border-b border-ink/20 py-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">Shared media & files</h2>
              <span className="text-xs text-muted-foreground">
                {attachments.data?.length ?? 0} items
              </span>
            </div>
            {(attachments.data ?? []).length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">
                No files have been shared in this conversation yet.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {(attachments.data ?? []).map((item) => (
                  <a
                    key={item.id}
                    href={item.signedUrl ?? undefined}
                    target="_blank"
                    rel="noreferrer"
                    className="min-w-0 overflow-hidden rounded-lg border border-ink/20 bg-card p-2 text-xs hover:bg-muted"
                  >
                    {item.mime_type.startsWith("image/") && item.signedUrl ? (
                      <img
                        src={item.signedUrl}
                        alt={item.file_name}
                        className="mb-2 h-24 w-full rounded object-cover"
                        loading="lazy"
                      />
                    ) : item.mime_type.startsWith("video/") && item.signedUrl ? (
                      <video
                        src={item.signedUrl}
                        className="mb-2 h-24 w-full rounded object-cover"
                        preload="metadata"
                      />
                    ) : (
                      <div className="mb-2 flex h-24 items-center justify-center rounded bg-muted">
                        <FileText className="h-8 w-8 text-muted-foreground" />
                      </div>
                    )}
                    <span className="block truncate font-semibold">{item.file_name}</span>
                    <span className="text-muted-foreground">
                      {(item.file_size / 1024 / 1024).toFixed(1)} MB
                    </span>
                  </a>
                ))}
              </div>
            )}
          </section>
        )}
        {showSearch && (
          <div className="flex items-center gap-2 border-b border-ink/20 py-2">
            <Input
              autoFocus
              value={messageSearch}
              onChange={(event) => setMessageSearch(event.target.value)}
              placeholder="Search this conversation…"
              aria-label="Search direct messages"
            />
            <span className="shrink-0 text-xs text-muted-foreground">
              {normalizedSearch
                ? filteredMessages.length + " found"
                : (msgs.data?.length ?? 0) + " messages"}
            </span>
            <Button
              size="icon"
              variant="ghost"
              aria-label="Clear search"
              onClick={() => setMessageSearch("")}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        )}
        <div className="flex-1 space-y-2 overflow-y-auto py-4">
          {msgs.data?.length === 0 && (
            <p className="text-center text-sm text-muted-foreground">Say hi 👋</p>
          )}
          {normalizedSearch && filteredMessages.length === 0 && (
            <p className="text-center text-sm text-muted-foreground">
              No messages match “{messageSearch.trim()}”.
            </p>
          )}
          {filteredMessages.map((m) => {
            const reply = m.reply_to_id
              ? msgs.data?.find((message) => message.id === m.reply_to_id)
              : null;
            const messageReactions = (reactions.data ?? []).filter(
              (reaction) => reaction.message_id === m.id,
            );
            const myReaction = messageReactions.find((reaction) => reaction.user_id === userId);
            return (
              <div
                key={m.id}
                className={cn(
                  "flex w-full flex-col",
                  m.sender_id === userId ? "items-end" : "items-start",
                )}
              >
                <div className="relative w-fit max-w-[88%]">
                  <div
                    className={cn(
                      "max-w-full whitespace-pre-wrap break-words rounded-[28px] border px-4 py-3 pr-10 text-[15px] font-medium shadow-sm",
                      m.sender_id === userId
                        ? "border-[#075EFF] bg-[#075EFF] text-white"
                        : "border-white bg-white text-slate-950",
                    )}
                  >
                    {reply && (
                      <span className="mb-2 block rounded-lg border-l-2 border-current/50 bg-black/10 px-2 py-1 text-xs opacity-80">
                        Replying to {reply.sender_id === userId ? "yourself" : "their message"}:{" "}
                        {reply.body.slice(0, 100)}
                      </span>
                    )}
                    {(pins.data ?? []).some((pin) => pin.message_id === m.id) && (
                      <span className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase opacity-80">
                        <Pin className="h-3 w-3" /> Pinned for you
                      </span>
                    )}
                    {m.body}
                    {m.expires_at && (
                      <span className="mt-1 flex items-center gap-1 text-[10px] opacity-75">
                        <Timer className="h-3 w-3" /> Disappears{" "}
                        {new Date(m.expires_at).toLocaleString()}
                      </span>
                    )}
                    {(attachments.data ?? [])
                      .filter((item) => item.message_id === m.id)
                      .map((item) => (
                        <div
                          key={item.id}
                          className="mt-2 flex max-w-full items-center gap-2 rounded-lg border border-current/20 p-2 text-xs"
                        >
                          {item.mime_type.startsWith("image/") && item.signedUrl ? (
                            <img
                              src={item.signedUrl}
                              alt={item.file_name}
                              className="h-20 max-w-28 rounded object-cover"
                            />
                          ) : item.mime_type.startsWith("video/") && item.signedUrl ? (
                            <video
                              src={item.signedUrl}
                              controls
                              className="max-h-32 max-w-40 rounded"
                            />
                          ) : item.mime_type.startsWith("audio/") && item.signedUrl ? (
                            <VoiceNotePlayer src={item.signedUrl} />
                          ) : (
                            <FileText className="h-5 w-5 shrink-0" />
                          )}
                          <a
                            href={item.signedUrl ?? undefined}
                            target="_blank"
                            rel="noreferrer"
                            className="min-w-0 break-all underline"
                          >
                            {item.file_name} · {(item.file_size / 1024 / 1024).toFixed(1)} MB
                          </a>
                        </div>
                      ))}
                    {m.sender_id === userId && (
                      <span
                        className="mt-1 flex items-center justify-end gap-1 text-[10px] font-bold text-white"
                        aria-label={m.read_at ? "Read" : m.delivered_at ? "Delivered" : "Sent"}
                      >
                        {m.read_at ? "Read" : m.delivered_at ? "Delivered" : "Sent"}
                        <CheckCheck className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                  <div className="absolute right-2 top-2 z-20">
                    <button
                      type="button"
                      onClick={() => setOpenMessageMenuId(openMessageMenuId === m.id ? null : m.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-700 shadow-sm hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      aria-label="Message actions"
                      aria-expanded={openMessageMenuId === m.id}
                    >
                      <MoreVertical className="h-4 w-4" />
                    </button>
                    {openMessageMenuId === m.id && (
                      <div className="absolute right-0 top-9 min-w-44 overflow-hidden rounded-xl border border-slate-200 bg-white p-1 text-sm text-slate-900 shadow-xl dark:border-slate-700 dark:bg-slate-900 dark:text-white">
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard?.writeText(m.body);
                            setOpenMessageMenuId(null);
                            toast.success("Message copied.");
                          }}
                          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Copy className="h-4 w-4" /> Copy
                        </button>
                        {m.sender_id === userId && (
                          <button
                            type="button"
                            onClick={() => {
                              void deleteMessage(m.id);
                              setOpenMessageMenuId(null);
                            }}
                            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                          >
                            <Trash2 className="h-4 w-4" /> Delete
                          </button>
                        )}
                        {m.sender_id === userId && (
                          <button
                            type="button"
                            onClick={() => {
                              beginEdit(m);
                              setOpenMessageMenuId(null);
                            }}
                            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <Pencil className="h-4 w-4" /> Edit
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            void forwardMessage(m);
                            setOpenMessageMenuId(null);
                          }}
                          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Forward className="h-4 w-4" /> Forward
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void togglePin(m.id);
                            setOpenMessageMenuId(null);
                          }}
                          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          {(pins.data ?? []).some((pin) => pin.message_id === m.id) ? (
                            <PinOff className="h-4 w-4" />
                          ) : (
                            <Pin className="h-4 w-4" />
                          )}
                          {(pins.data ?? []).some((pin) => pin.message_id === m.id)
                            ? "Unpin"
                            : "Pin"}
                        </button>
                        {m.sender_id !== userId && (
                          <div className="border-t border-slate-200 px-3 py-2 dark:border-slate-700">
                            <div className="mb-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                              React
                            </div>
                            <div className="flex items-center justify-between gap-1">
                              {["❤️", "😂", "😮", "😢", "👍", "🙏"].map((emoji) => (
                                <button
                                  key={emoji}
                                  type="button"
                                  onClick={() => {
                                    void toggleReaction(m.id, emoji);
                                    setOpenMessageMenuId(null);
                                  }}
                                  aria-label={`React with ${emoji}`}
                                  className={cn(
                                    "rounded-md p-1 hover:bg-slate-100 dark:hover:bg-slate-800",
                                    myReaction?.emoji === emoji && "bg-primary/10",
                                  )}
                                >
                                  {emoji}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            beginReply(m);
                            setOpenMessageMenuId(null);
                          }}
                          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          <Reply className="h-4 w-4" /> Reply
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          {otherTyping && (
            <p className="px-2 text-xs text-muted-foreground" aria-live="polite">
              Typing…
            </p>
          )}
          <div ref={bottom} />
        </div>
        <footer className="fixed inset-x-0 bottom-0 z-[1400] bg-[#f0f0f0] px-2 pt-3 pb-[calc(10px+env(safe-area-inset-bottom))] text-slate-950 dark:bg-[#171717] dark:text-white">
          {(replyTo || editingMessageId) && (
            <div className="mb-2 flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs">
              <span className="min-w-0 flex-1 truncate">
                {editingMessageId ? "Editing message" : `Replying to: ${replyTo?.body ?? ""}`}
              </span>
              <button
                type="button"
                onClick={() => {
                  setReplyTo(null);
                  setEditingMessageId(null);
                  setBody("");
                }}
                aria-label="Cancel reply or edit"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
          {recording && (
            <p className="mb-2 text-center text-xs font-semibold text-red-600" aria-live="polite">
              Recording voice note · {Math.floor(recordingSeconds / 60)}:
              {String(recordingSeconds % 60).padStart(2, "0")} · Tap stop when finished
            </p>
          )}
          {selectedFile && (
            <div className="mb-2 flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs">
              <span className="min-w-0 flex-1 truncate">
                {selectedFile.name} · {(selectedFile.size / 1024 / 1024).toFixed(1)} MB
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedFile(null);
                  if (attachmentInput.current) attachmentInput.current.value = "";
                }}
                aria-label="Remove attachment"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
          <form onSubmit={send} className="mx-auto flex w-full min-w-0 items-center gap-1">
            <input
              ref={cameraInput}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
            />
            <input
              ref={attachmentInput}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime,audio/mpeg,audio/wav,audio/ogg,audio/webm,audio/mp4,application/pdf"
              className="hidden"
              onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
            />
            <div className="flex min-w-0 flex-1 items-center rounded-full bg-white px-3 text-slate-950 shadow-sm">
              <button
                type="button"
                aria-label="Insert emoji"
                onClick={() => handleBodyChange(body + "😊")}
                className="flex h-14 w-10 shrink-0 items-center justify-center"
              >
                <Smile className="h-7 w-7" strokeWidth={2.4} />
              </button>
              <input
                value={body}
                onChange={(e) => handleBodyChange(e.target.value)}
                disabled={recording}
                placeholder={
                  editingMessageId ? "Edit your message…" : replyTo ? "Write a reply…" : "Message…"
                }
                maxLength={2000}
                className="min-w-0 h-14 flex-1 border-0 bg-transparent px-2 py-3 text-base text-slate-950 outline-none placeholder:text-slate-500 focus:ring-0"
              />

              <button
                type="button"
                aria-label="Attach a file"
                disabled={sending || recording || otherId === userId}
                onClick={() => attachmentInput.current?.click()}
                className="flex h-12 w-8 shrink-0 items-center justify-center text-slate-600 disabled:opacity-50"
              >
                <Paperclip className="h-7 w-7" strokeWidth={2.4} />
              </button>
              <button
                type="button"
                aria-label="Take a photo"
                disabled={sending || recording || otherId === userId}
                onClick={() => cameraInput.current?.click()}
                className="flex h-12 w-8 shrink-0 items-center justify-center text-slate-600"
              >
                <Camera className="h-7 w-7" strokeWidth={2.4} />
              </button>
            </div>
            <button
              disabled={
                (!body.trim() && !selectedFile) || sending || recording || otherId === userId
              }
              hidden={!body.trim() && !selectedFile}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white disabled:opacity-50"
              aria-label="Send"
            >
              <Send className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label={recording ? "Stop voice recording" : "Record a voice note"}
              disabled={sending || otherId === userId || (!!selectedFile && !recording)}
              onClick={() => (recording ? stopVoiceRecording() : void startVoiceRecording())}
              className={cn(
                "flex h-12 w-12 shrink-0 items-center justify-center rounded-full disabled:opacity-50",
                recording ? "bg-red-600 text-white" : "bg-[#343638] text-white",
              )}
            >
              {recording ? (
                <Square className="h-4 w-4" />
              ) : (
                <Mic className="h-5 w-5" strokeWidth={2.4} />
              )}
            </button>
          </form>
        </footer>
      </main>
    </div>
  );
}
