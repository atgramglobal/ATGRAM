import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import {
  Send,
  Users,
  MessageCircle,
  UserPlus,
  Pencil,
  Reply,
  Trash2,
  LogOut,
  Check,
  X,
  Search,
  Paperclip,
  FileText,
  Mic,
  Square,
  Vote,
  ArrowLeft,
  Smile,
  Camera,
  MoreVertical,
  Copy,
  Forward,
  Pin,
  PinOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { ChatsHubNav } from "@/components/ChatsHubNav";
import { VoiceNotePlayer } from "@/components/VoiceNotePlayer";
import { ScheduledMessagesPanel } from "@/components/ScheduledMessagesPanel";

export const Route = createFileRoute("/_authenticated/group-chat/$groupId")({
  head: () => ({
    meta: [
      { title: "Group Chat — ATFUN" },
      { name: "description", content: "Private group messaging on ATFUN." },
      { property: "og:title", content: "Group Chat — ATFUN" },
      { property: "og:description", content: "Private group messaging on ATFUN." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: GroupChat,
});

function GroupChat() {
  const { groupId } = Route.useParams();
  const { userId } = Route.useRouteContext();
  const db = supabase as any;
  const qc = useQueryClient();
  const navigate = useNavigate();
  const draftStorageKey = `atfun-draft:group:${userId}:${groupId}`;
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
  const [recording, setRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const recorder = useRef<MediaRecorder | null>(null);
  const recordingStream = useRef<MediaStream | null>(null);
  const recordingTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const attachmentInput = useRef<HTMLInputElement>(null);
  const [replyingTo, setReplyingTo] = useState<any>(null);
  const [openMessageMenuId, setOpenMessageMenuId] = useState<string | null>(null);
  const [editingMessage, setEditingMessage] = useState<any>(null);
  const [sending, setSending] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");
  const [inviteUsername, setInviteUsername] = useState("");
  const [memberBusy, setMemberBusy] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [showCreatePoll, setShowCreatePoll] = useState(false);
  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOptions, setPollOptions] = useState(["", ""]);
  const [messageSearch, setMessageSearch] = useState("");
  const [typingUserIds, setTypingUserIds] = useState<string[]>([]);
  const typingChannel = useRef<any>(null);
  const typingStopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingExpiryTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const lastTypingSent = useRef(0);
  const bottom = useRef<HTMLDivElement>(null);
  const key = ["group-messages", groupId];
  const group = useQuery({
    queryKey: ["group", groupId],
    queryFn: async () => {
      const { data, error } = await db
        .from("group_conversations")
        .select("*")
        .eq("id", groupId)
        .single();
      if (error) throw error;
      return data;
    },
  });
  const messages = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { data, error } = await db
        .from("group_messages")
        .select("*")
        .eq("conversation_id", groupId)
        .order("created_at");
      if (error) throw error;
      return data ?? [];
    },
  });
  const attachments = useQuery({
    queryKey: ["group-message-attachments", groupId],
    queryFn: async () => {
      const { data, error } = await db
        .from("group_message_attachments")
        .select("id,message_id,sender_id,storage_path,file_name,mime_type,file_size")
        .eq("conversation_id", groupId);
      if (error) throw error;
      const rows = data ?? [];
      if (!rows.length) return [];
      const { data: signed, error: signedError } = await supabase.storage
        .from("media")
        .createSignedUrls(
          rows.map((row: any) => row.storage_path),
          60 * 60,
        );
      if (signedError) throw signedError;
      return rows.map((row: any, index: number) => ({
        ...row,
        signedUrl: signed?.[index]?.signedUrl ?? null,
      }));
    },
  });
  const polls = useQuery({
    queryKey: ["group-polls", groupId],
    queryFn: async () => {
      const { data, error } = await db
        .from("group_polls")
        .select("*")
        .eq("conversation_id", groupId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  const pollVotes = useQuery({
    queryKey: ["group-poll-votes", groupId],
    queryFn: async () => {
      const { data, error } = await db
        .from("group_poll_votes")
        .select("poll_id,user_id,option_index")
        .in(
          "poll_id",
          (polls.data ?? []).map((p: any) => p.id),
        );
      if (error) throw error;
      return data ?? [];
    },
    enabled: (polls.data ?? []).length > 0,
  });
  const reactions = useQuery({
    queryKey: ["group-message-reactions", groupId],
    queryFn: async () => {
      const { data, error } = await db
        .from("group_message_reactions")
        .select("id,message_id,user_id,emoji")
        .eq("conversation_id", groupId);
      if (error) throw error;
      return data ?? [];
    },
  });
  const pins = useQuery({
    queryKey: ["group-message-pins", groupId, userId],
    queryFn: async () => {
      const { data, error } = await db
        .from("group_message_pins")
        .select("message_id,user_id,created_at")
        .eq("conversation_id", groupId)
        .eq("user_id", userId);
      if (error) throw error;
      return data ?? [];
    },
  });
  const reads = useQuery({
    queryKey: ["group-message-reads", groupId],
    queryFn: async () => {
      const { data, error } = await db
        .from("group_message_reads")
        .select("message_id,user_id,read_at")
        .eq("conversation_id", groupId);
      if (error) throw error;
      return data ?? [];
    },
  });
  const members = useQuery({
    queryKey: ["group-members", groupId],
    queryFn: async () => {
      const { data, error } = await db
        .from("group_members")
        .select("user_id,role,joined_at")
        .eq("conversation_id", groupId)
        .order("joined_at");
      if (error) throw error;
      const ids = (data ?? []).map((m: { user_id: string }) => m.user_id);
      if (!ids.length) return [];
      const { data: profiles, error: profileError } = await db
        .from("profiles")
        .select("id,username,display_name,avatar_url")
        .in("id", ids);
      if (profileError) throw profileError;
      return (data ?? []).map((m: any) => ({
        ...m,
        profile: (profiles ?? []).find((p: any) => p.id === m.user_id),
      }));
    },
  });
  const isOwner = group.data?.created_by === userId;
  const isAdmin = (members.data ?? []).some(
    (member: any) => member.user_id === userId && member.role === "admin",
  );
  const canManageMembers = isOwner || isAdmin;
  const normalizedSearch = messageSearch.trim().toLocaleLowerCase();
  const filteredMessages = (messages.data ?? []).filter(
    (message: any) =>
      !normalizedSearch ||
      String(message.body ?? "")
        .toLocaleLowerCase()
        .includes(normalizedSearch),
  );

  useEffect(() => {
    const channel = supabase
      .channel("group-chat-" + groupId)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "group_members",
          filter: "conversation_id=eq." + groupId,
        },
        () => {
          void qc.invalidateQueries({ queryKey: ["group-members", groupId] });
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "group_messages",
          filter: "conversation_id=eq." + groupId,
        },
        (payload) => {
          if (payload.eventType === "DELETE") {
            const deletedId = (payload.old as any)?.id;
            if (deletedId)
              qc.setQueryData<any[]>(key, (old = []) => old.filter((m) => m.id !== deletedId));
            return;
          }
          const message = payload.new as any;
          if (message?.id)
            qc.setQueryData<any[]>(key, (old = []) =>
              old.some((m) => m.id === message.id) ? old : [...old, message],
            );
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "group_message_attachments",
          filter: "conversation_id=eq." + groupId,
        },
        () => {
          void qc.invalidateQueries({ queryKey: ["group-message-attachments", groupId] });
        },
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "group_message_reads",
          filter: "conversation_id=eq." + groupId,
        },
        (payload) => {
          const receipt = payload.new as any;
          qc.setQueryData<any[]>(["group-message-reads", groupId], (old = []) =>
            old.some((r) => r.message_id === receipt.message_id && r.user_id === receipt.user_id)
              ? old
              : [...old, receipt],
          );
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "group_message_reactions",
          filter: "conversation_id=eq." + groupId,
        },
        () => {
          void qc.invalidateQueries({ queryKey: ["group-message-reactions", groupId] });
        },
      )
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        const senderId = payload?.userId as string | undefined;
        if (!senderId || senderId === userId) return;
        const previous = typingExpiryTimers.current.get(senderId);
        if (previous) clearTimeout(previous);
        if (payload?.isTyping) {
          setTypingUserIds((current) =>
            current.includes(senderId) ? current : [...current, senderId],
          );
          const expiry = setTimeout(() => {
            setTypingUserIds((current) => current.filter((id) => id !== senderId));
            typingExpiryTimers.current.delete(senderId);
          }, 2400);
          typingExpiryTimers.current.set(senderId, expiry);
        } else {
          setTypingUserIds((current) => current.filter((id) => id !== senderId));
          typingExpiryTimers.current.delete(senderId);
        }
      })
      .subscribe((status) => {
        if (status === "SUBSCRIBED") typingChannel.current = channel;
      });
    return () => {
      typingChannel.current = null;
      if (typingStopTimer.current) clearTimeout(typingStopTimer.current);
      typingExpiryTimers.current.forEach((timer) => clearTimeout(timer));
      typingExpiryTimers.current.clear();
      void supabase.removeChannel(channel);
    };
  }, [groupId, qc]);
  useEffect(() => {
    if (!messages.data?.length) return;
    const alreadyRead = new Set(
      (reads.data ?? []).filter((r: any) => r.user_id === userId).map((r: any) => r.message_id),
    );
    const incoming = messages.data.filter(
      (m: any) => m.sender_id !== userId && !alreadyRead.has(m.id),
    );
    if (!incoming.length) return;
    void db
      .from("group_message_reads")
      .upsert(
        incoming.map((m: any) => ({ message_id: m.id, conversation_id: groupId, user_id: userId })),
        { onConflict: "message_id,user_id", ignoreDuplicates: true },
      )
      .then(({ error }: { error: any }) => {
        if (!error) void qc.invalidateQueries({ queryKey: ["group-message-reads", groupId] });
      });
  }, [messages.data, reads.data, userId, groupId, db, qc]);
  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.data?.length]);
  useEffect(
    () => () => {
      if (recordingTimer.current) clearInterval(recordingTimer.current);
      recorder.current?.stream.getTracks().forEach((track) => track.stop());
      recordingStream.current?.getTracks().forEach((track) => track.stop());
    },
    [],
  );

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

  async function createPoll(event: React.FormEvent) {
    event.preventDefault();
    const question = pollQuestion.trim();
    const options = pollOptions.map((option) => option.trim()).filter(Boolean);
    if (!question || options.length < 2 || options.length > 6) {
      toast.error("A poll needs a question and 2–6 options.");
      return;
    }
    const { error } = await db.from("group_polls").insert({
      conversation_id: groupId,
      created_by: userId,
      question,
      options,
    });
    if (error) {
      toast.error(error.message || "Poll could not be created.");
      return;
    }
    setPollQuestion("");
    setPollOptions(["", ""]);
    setShowCreatePoll(false);
    await qc.invalidateQueries({ queryKey: ["group-polls", groupId] });
    toast.success("Poll shared with the group.");
  }

  async function voteInPoll(pollId: string, optionIndex: number) {
    const { error } = await db.from("group_poll_votes").upsert(
      {
        poll_id: pollId,
        user_id: userId,
        option_index: optionIndex,
      },
      { onConflict: "poll_id,user_id" },
    );
    if (error) {
      toast.error(error.message || "Your vote could not be saved.");
      return;
    }
    await qc.invalidateQueries({ queryKey: ["group-poll-votes", groupId] });
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (editingMessage) {
      const updated = body.trim();
      if (!updated) return;
      const { error } = await db
        .from("group_messages")
        .update({ body: updated })
        .eq("id", editingMessage.id)
        .eq("sender_id", userId);
      if (error) {
        toast.error("Message could not be edited.");
        return;
      }
      setEditingMessage(null);
      setBody("");
      await qc.invalidateQueries({ queryKey: key });
      toast.success("Message updated.");
      return;
    }
    const text = body.trim();
    const file = selectedFile;
    if ((!text && !file) || sending) return;
    setSending(true);
    let uploadedPath: string | null = null;
    let createdMessageId: string | null = null;
    try {
      if (file) {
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
        const normalizedMime = file.type.split(";")[0] ?? file.type;
        if (!allowed.has(normalizedMime))
          throw new Error("Choose an image, video, audio file or PDF.");
        if (
          !file.type.startsWith("image/") &&
          !file.type.startsWith("video/") &&
          file.size > 20 * 1024 * 1024
        )
          throw new Error("Audio and document attachments must be 20 MB or smaller.");
      }
      const messageBody = text || (file ? "Shared an attachment" : "");
      const { data, error } = await db
        .from("group_messages")
        .insert({
          conversation_id: groupId,
          sender_id: userId,
          body: messageBody,
          reply_to_message_id: replyingTo?.id ?? null,
        })
        .select()
        .single();
      if (error) throw error;
      createdMessageId = data.id;
      if (file) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100) || "attachment";
        uploadedPath = `${userId}/${groupId}/${crypto.randomUUID()}-${safeName}`;
        const { error: uploadError } = await supabase.storage
          .from("media")
          .upload(uploadedPath, file, { contentType: file.type, upsert: false });
        if (uploadError) throw uploadError;
        const { error: attachmentError } = await db.from("group_message_attachments").insert({
          conversation_id: groupId,
          message_id: data.id,
          sender_id: userId,
          storage_path: uploadedPath,
          file_name: file.name.slice(0, 180),
          mime_type: file.type.split(";")[0],
          file_size: file.size,
        });
        if (attachmentError) throw attachmentError;
      }
      setBody("");
      setSelectedFile(null);
      if (attachmentInput.current) attachmentInput.current.value = "";
      setReplyingTo(null);
      if (typingStopTimer.current) clearTimeout(typingStopTimer.current);
      publishTyping(false);
      qc.setQueryData<any[]>(key, (old = []) =>
        old.some((m) => m.id === data.id) ? old : [...old, data],
      );
      void qc.invalidateQueries({ queryKey: ["group-message-attachments", groupId] });
    } catch (error) {
      if (uploadedPath) await supabase.storage.from("media").remove([uploadedPath]);
      if (createdMessageId)
        await db.from("group_messages").delete().eq("id", createdMessageId).eq("sender_id", userId);
      toast.error(error instanceof Error ? error.message : "Message could not be sent.");
    } finally {
      setSending(false);
    }
  }

  async function toggleReaction(messageId: string, emoji: string) {
    const existing = reactions.data?.find(
      (r: any) => r.message_id === messageId && r.user_id === userId && r.emoji === emoji,
    );
    if (existing) {
      const { error } = await db.from("group_message_reactions").delete().eq("id", existing.id);
      if (error) {
        toast.error("Could not remove reaction.");
        return;
      }
    } else {
      const { error } = await db
        .from("group_message_reactions")
        .insert({ message_id: messageId, conversation_id: groupId, user_id: userId, emoji });
      if (error) {
        toast.error(error.code === "23505" ? "Reaction already added." : "Could not add reaction.");
        return;
      }
    }
    await qc.invalidateQueries({ queryKey: ["group-message-reactions", groupId] });
  }

  async function togglePin(messageId: string) {
    const pinned = (pins.data ?? []).some((pin: any) => pin.message_id === messageId);
    const result = pinned
      ? await db
          .from("group_message_pins")
          .delete()
          .eq("message_id", messageId)
          .eq("user_id", userId)
      : await db
          .from("group_message_pins")
          .insert({ message_id: messageId, conversation_id: groupId, user_id: userId });
    if (result.error) {
      toast.error(pinned ? "Message could not be unpinned." : "Message could not be pinned.");
      return;
    }
    await qc.invalidateQueries({ queryKey: ["group-message-pins", groupId, userId] });
    toast.success(pinned ? "Message unpinned." : "Message pinned.");
  }

  async function forwardMessage(message: any) {
    const raw = window.prompt("Enter the ATFUN username to forward this message to:");
    if (!raw?.trim()) return;
    const username = raw.trim().replace(/^@/, "");
    const { data: recipient, error: lookupError } = await supabase
      .from("profiles")
      .select("id,username")
      .ilike("username", username)
      .maybeSingle();
    if (lookupError || !recipient) {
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
      body: "Forwarded message:\\n" + message.body,
    });
    if (error) {
      toast.error("Message could not be forwarded.");
      return;
    }
    toast.success("Message forwarded to @" + recipient.username + ".");
  }

  async function deleteMessage(message: any) {
    if (message.sender_id !== userId && !isOwner) return;
    if (!window.confirm("Delete this group message for everyone?")) return;
    const ownAttachments = (attachments.data ?? []).filter(
      (item: any) =>
        item.message_id === message.id && (item.sender_id === userId || canManageMembers),
    );
    const { error } = await db
      .from("group_messages")
      .delete()
      .eq("id", message.id)
      .eq("conversation_id", groupId);
    if (error) {
      toast.error(error.message || "Could not delete message.");
      return;
    }
    qc.setQueryData<any[]>(key, (old = []) => old.filter((item) => item.id !== message.id));
    if (ownAttachments.length)
      await supabase.storage
        .from("media")
        .remove(ownAttachments.map((item: any) => item.storage_path));
    await qc.invalidateQueries({ queryKey: ["group-message-attachments", groupId] });
    await qc.invalidateQueries({ queryKey: ["group-message-reads", groupId] });
    await qc.invalidateQueries({ queryKey: ["group-message-reactions", groupId] });
    toast.success("Message deleted.");
  }

  async function saveTitle() {
    const title = titleDraft.trim();
    if (!title || title.length > 80) {
      toast.error("Group name must be 1–80 characters.");
      return;
    }
    const { error } = await db
      .from("group_conversations")
      .update({ title })
      .eq("id", groupId)
      .eq("created_by", userId);
    if (error) {
      toast.error(error.message);
      return;
    }
    setEditingTitle(false);
    await qc.invalidateQueries({ queryKey: ["group", groupId] });
    await qc.invalidateQueries({ queryKey: ["group-conversations", userId] });
    toast.success("Group name updated.");
  }

  async function addMember(e: React.FormEvent) {
    e.preventDefault();
    const username = inviteUsername.trim().replace(/^@/, "").toLowerCase();
    if (!username || memberBusy) return;
    setMemberBusy(true);
    try {
      const { data: profile, error: lookupError } = await db
        .from("profiles")
        .select("id,username")
        .eq("username", username)
        .maybeSingle();
      if (lookupError) throw lookupError;
      if (!profile) throw new Error("That username was not found.");
      if (profile.id === userId || members.data?.some((m: any) => m.user_id === profile.id))
        throw new Error("That person is already in this group.");
      const { error } = await db
        .from("group_members")
        .insert({ conversation_id: groupId, user_id: profile.id, role: "member" });
      if (error) throw error;
      setInviteUsername("");
      await qc.invalidateQueries({ queryKey: ["group-members", groupId] });
      toast.success("Member added.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not add member.");
    } finally {
      setMemberBusy(false);
    }
  }

  async function updateMemberRole(memberId: string, role: "admin" | "member") {
    if (!isOwner || memberId === userId) return;
    const { error } = await db
      .from("group_members")
      .update({ role })
      .eq("conversation_id", groupId)
      .eq("user_id", memberId);
    if (error) {
      toast.error(error.message || "Could not update member role.");
      return;
    }
    await qc.invalidateQueries({ queryKey: ["group-members", groupId] });
    toast.success(role === "admin" ? "Group admin appointed." : "Admin role removed.");
  }

  async function removeMember(memberId: string) {
    if (!canManageMembers || memberId === userId) return;
    const { error } = await db
      .from("group_members")
      .delete()
      .eq("conversation_id", groupId)
      .eq("user_id", memberId);
    if (error) {
      toast.error(error.message);
      return;
    }
    await qc.invalidateQueries({ queryKey: ["group-members", groupId] });
    toast.success("Member removed.");
  }

  async function leaveGroup() {
    if (isOwner) {
      const confirmed = window.confirm("Delete this group and its messages for everyone?");
      if (!confirmed) return;
      const { error } = await db
        .from("group_conversations")
        .delete()
        .eq("id", groupId)
        .eq("created_by", userId);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Group deleted.");
    } else {
      const { error } = await db
        .from("group_members")
        .delete()
        .eq("conversation_id", groupId)
        .eq("user_id", userId);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("You left the group.");
    }
    await qc.invalidateQueries({ queryKey: ["group-conversations", userId] });
    navigate({ to: "/groups" });
  }

  if (group.isError || messages.isError)
    return (
      <div role="alert" className="space-y-3 py-10 text-center">
        <p>This group conversation couldn't load.</p>
        <Button
          variant="outline"
          onClick={() => {
            void group.refetch();
            void messages.refetch();
            void members.refetch();
          }}
        >
          Try again
        </Button>
      </div>
    );
  return (
    <div className="flex h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom))] flex-col md:h-[100dvh]">
      <ScheduledMessagesPanel senderId={userId} conversationId={groupId} />
      <header className="sticky top-0 z-40 flex shrink-0 items-center gap-3 border-b border-slate-300 bg-[#f3f3f3] px-3 py-3 text-slate-950 shadow-sm">
        <Link
          to="/groups"
          aria-label="Back to private groups"
          className="grid h-10 w-10 shrink-0 place-items-center"
        >
          <ArrowLeft className="h-7 w-7" strokeWidth={2.5} />
        </Link>
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-[3px] border-emerald-800 bg-pink-100 text-pink-600">
          <Users className="h-7 w-7" />
        </span>
        <div className="min-w-0 flex-1">
          {editingTitle ? (
            <div className="flex gap-1">
              <Input
                autoFocus
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                maxLength={80}
                aria-label="Group name"
              />
              <Button size="icon" onClick={() => void saveTitle()} aria-label="Save group name">
                <Check />
              </Button>
              <Button
                size="icon"
                variant="outline"
                onClick={() => setEditingTitle(false)}
                aria-label="Cancel"
              >
                <X />
              </Button>
            </div>
          ) : (
            <h1 className="truncate text-lg font-extrabold">{group.data?.title ?? "Group chat"}</h1>
          )}
          <button
            className="text-xs text-muted-foreground underline"
            onClick={() => setShowMembers((v) => !v)}
          >
            {members.data?.length ?? 0} members · {showMembers ? "Hide members" : "View members"}
          </button>
        </div>
        <Button
          size="icon"
          variant={showCreatePoll ? "secondary" : "ghost"}
          aria-label="Create a group poll"
          onClick={() => setShowCreatePoll((value) => !value)}
        >
          <Vote className="h-4 w-4" />
        </Button>
        <Button
          size="icon"
          variant={showGallery ? "secondary" : "ghost"}
          aria-label={showGallery ? "Close shared media gallery" : "Open shared media gallery"}
          onClick={() => setShowGallery((value) => !value)}
        >
          <FileText className="h-4 w-4" />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          aria-label={showSearch ? "Close message search" : "Search messages"}
          onClick={() => {
            setShowSearch((value) => !value);
            setMessageSearch("");
          }}
        >
          <Search className="h-4 w-4" />
        </Button>
        {isOwner && !editingTitle && (
          <Button
            size="icon"
            variant="ghost"
            aria-label="Rename group"
            onClick={() => {
              setTitleDraft(group.data?.title ?? "");
              setEditingTitle(true);
            }}
          >
            <Pencil className="h-4 w-4" />
          </Button>
        )}
        <Button
          size="icon"
          variant="ghost"
          aria-label={isOwner ? "Delete group" : "Leave group"}
          onClick={() => void leaveGroup()}
        >
          <LogOut className="h-4 w-4" />
        </Button>
      </header>
      {showCreatePoll && (
        <form onSubmit={createPoll} className="space-y-2 border-b border-ink/20 py-3">
          <h2 className="text-sm font-bold">Create a poll</h2>
          <Input
            value={pollQuestion}
            onChange={(event) => setPollQuestion(event.target.value)}
            placeholder="Ask the group a question"
            maxLength={300}
          />
          {pollOptions.map((option, index) => (
            <div key={index} className="flex gap-2">
              <Input
                value={option}
                onChange={(event) =>
                  setPollOptions((current) =>
                    current.map((item, itemIndex) =>
                      itemIndex === index ? event.target.value : item,
                    ),
                  )
                }
                placeholder={`Option ${index + 1}`}
                maxLength={120}
              />
              {pollOptions.length > 2 && (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  aria-label="Remove option"
                  onClick={() =>
                    setPollOptions((current) =>
                      current.filter((_, itemIndex) => itemIndex !== index),
                    )
                  }
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            {pollOptions.length < 6 && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setPollOptions((current) => [...current, ""])}
              >
                Add option
              </Button>
            )}
            <Button
              type="submit"
              size="sm"
              disabled={
                !pollQuestion.trim() || pollOptions.filter((item) => item.trim()).length < 2
              }
            >
              Share poll
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setShowCreatePoll(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      )}
      {(polls.data ?? []).length > 0 && (
        <section className="space-y-3 border-b border-ink/20 py-3">
          <h2 className="text-sm font-bold">Group polls</h2>
          {(polls.data ?? []).map((poll: any) => {
            const votes = (pollVotes.data ?? []).filter((vote: any) => vote.poll_id === poll.id);
            const myVote = votes.find((vote: any) => vote.user_id === userId)?.option_index;
            return (
              <div key={poll.id} className="space-y-2 rounded-xl border border-ink/20 bg-card p-3">
                <p className="font-semibold">{poll.question}</p>
                {poll.options.map((option: string, index: number) => {
                  const count = votes.filter((vote: any) => vote.option_index === index).length;
                  const percent = votes.length ? Math.round((count / votes.length) * 100) : 0;
                  return (
                    <button
                      key={index}
                      type="button"
                      onClick={() => void voteInPoll(poll.id, index)}
                      className={cn(
                        "relative flex w-full items-center justify-between overflow-hidden rounded-lg border px-3 py-2 text-left text-sm",
                        myVote === index
                          ? "border-primary bg-primary/10"
                          : "border-ink/20 hover:bg-muted",
                      )}
                    >
                      <span className="relative z-10">
                        {option}
                        {myVote === index ? " · Your vote" : ""}
                      </span>
                      <span className="relative z-10 tabular-nums">
                        {count} · {percent}%
                      </span>
                      <span
                        className="absolute inset-y-0 left-0 bg-primary/10"
                        style={{ width: `${percent}%` }}
                      />
                    </button>
                  );
                })}
                <p className="text-xs text-muted-foreground">
                  {votes.length} {votes.length === 1 ? "vote" : "votes"} · Tap an option to vote or
                  change your vote
                </p>
              </div>
            );
          })}
        </section>
      )}
      {showGallery && (
        <section className="max-h-64 space-y-2 overflow-y-auto border-b border-ink/20 py-3">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-sm">Shared media & files</h2>
            <span className="text-xs text-muted-foreground">
              {attachments.data?.length ?? 0} items
            </span>
          </div>
          {(attachments.data ?? []).length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              No files have been shared in this group yet.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {(attachments.data ?? []).map((item: any) => (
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
            placeholder="Search messages in this group…"
            aria-label="Search group messages"
          />
          <span className="shrink-0 text-xs text-muted-foreground">
            {normalizedSearch
              ? filteredMessages.length + " found"
              : (messages.data?.length ?? 0) + " messages"}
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
      {showMembers && (
        <section className="max-h-48 space-y-2 overflow-y-auto border-b border-ink/20 py-3">
          {canManageMembers && (
            <form onSubmit={addMember} className="flex gap-2">
              <Input
                value={inviteUsername}
                onChange={(e) => setInviteUsername(e.target.value)}
                placeholder="Add member by username"
                maxLength={20}
              />
              <Button type="submit" size="sm" disabled={memberBusy || !inviteUsername.trim()}>
                <UserPlus className="mr-1 h-4 w-4" />
                Add
              </Button>
            </form>
          )}
          {members.data?.map((member: any) => (
            <div key={member.user_id} className="flex items-center gap-2 text-sm">
              <span className="min-w-0 flex-1 truncate">
                @{member.profile?.username ?? "member"} {member.user_id === userId ? "(you)" : ""}
              </span>
              <span className="text-xs text-muted-foreground">
                {member.role === "owner" ? "Owner" : member.role === "admin" ? "Admin" : "Member"}
              </span>
              {isOwner && member.user_id !== userId && member.role !== "owner" && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    void updateMemberRole(
                      member.user_id,
                      member.role === "admin" ? "member" : "admin",
                    )
                  }
                >
                  {member.role === "admin" ? "Remove admin" : "Make admin"}
                </Button>
              )}
              {canManageMembers &&
                member.user_id !== userId &&
                member.role !== "owner" &&
                (isOwner || member.role === "member") && (
                  <Button
                    size="icon"
                    variant="ghost"
                    aria-label={"Remove @" + (member.profile?.username ?? "member")}
                    onClick={() => void removeMember(member.user_id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
            </div>
          ))}
        </section>
      )}
      <div className="flex-1 space-y-2 overflow-y-auto py-4">
        {messages.isLoading && (
          <p className="text-center text-sm text-muted-foreground">Loading messages…</p>
        )}
        {messages.data?.length === 0 && (
          <p className="text-center text-sm text-muted-foreground">Start the conversation 👋</p>
        )}
        {normalizedSearch && filteredMessages.length === 0 && (
          <p className="text-center text-sm text-muted-foreground">
            No messages match “{messageSearch.trim()}”.
          </p>
        )}
        {normalizedSearch && filteredMessages.length > 0 && (
          <p className="px-2 text-xs text-muted-foreground">
            Showing {filteredMessages.length} matching messages
          </p>
        )}
        {filteredMessages.map((m: any) => {
          const grouped = (reactions.data ?? [])
            .filter((r: any) => r.message_id === m.id)
            .reduce((acc: Record<string, any[]>, r: any) => {
              (acc[r.emoji] ??= []).push(r);
              return acc;
            }, {});
          return (
            <div
              key={m.id}
              className={cn(
                "flex w-full",
                m.sender_id === userId ? "justify-end" : "justify-start",
              )}
            >
              <div className="relative w-fit max-w-[86%]">
                <div
                  className={cn(
                    "rounded-[24px] border-0 px-4 py-3 pr-10 shadow-sm",
                    m.sender_id === userId
                      ? "rounded-br-md bg-[#075EFF] text-white"
                      : "rounded-bl-md bg-white text-slate-950",
                  )}
                >
                  {m.reply_to_message_id && (
                    <div className="mb-2 rounded-lg border-l-2 border-primary/70 bg-black/10 px-2 py-1 text-xs opacity-80">
                      <span className="font-semibold">Replying to</span>
                      <p className="line-clamp-2">
                        {messages.data?.find((parent: any) => parent.id === m.reply_to_message_id)
                          ?.body ?? "Earlier message"}
                      </p>
                    </div>
                  )}
                  <p className="whitespace-pre-wrap break-words text-sm">{m.body}</p>
                  {(attachments.data ?? [])
                    .filter((item: any) => item.message_id === m.id)
                    .map((item: any) => (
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
                  <p
                    className={cn(
                      "mt-1 text-right text-[10px]",
                      m.sender_id === userId ? "text-white/80" : "text-slate-500",
                    )}
                  >
                    {new Date(m.created_at).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                    {m.sender_id === userId
                      ? ` · Seen by ${(reads.data ?? []).filter((r: any) => r.message_id === m.id && r.user_id !== userId).length}`
                      : ""}
                  </p>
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
                      {(m.sender_id === userId || isOwner) && (
                        <button
                          type="button"
                          onClick={() => {
                            void deleteMessage(m);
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
                            setEditingMessage(m);
                            setReplyingTo(null);
                            setBody(m.body);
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
                        {(pins.data ?? []).some((pin: any) => pin.message_id === m.id) ? (
                          <PinOff className="h-4 w-4" />
                        ) : (
                          <Pin className="h-4 w-4" />
                        )}
                        {(pins.data ?? []).some((pin: any) => pin.message_id === m.id)
                          ? "Unpin"
                          : "Pin"}
                      </button>
                      {m.sender_id !== userId && (
                        <div className="border-t border-slate-200 px-3 py-2 dark:border-slate-700">
                          <div className="mb-1 text-[10px] font-bold uppercase tracking-wide text-slate-500">
                            React
                          </div>
                          <div className="flex items-center justify-between gap-1">
                            {["👍", "❤️", "😂", "😮", "😢", "🎉"].map((emoji) => (
                              <button
                                key={emoji}
                                type="button"
                                onClick={() => {
                                  void toggleReaction(m.id, emoji);
                                  setOpenMessageMenuId(null);
                                }}
                                aria-label={"React with " + emoji}
                                className="rounded-md p-1 hover:bg-slate-100 dark:hover:bg-slate-800"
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
                          setReplyingTo(m);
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
        {typingUserIds.length > 0 && (
          <p className="px-2 text-xs italic text-muted-foreground">
            {typingUserIds
              .map(
                (id) =>
                  members.data?.find((member: any) => member.user_id === id)?.profile?.username ??
                  "Someone",
              )
              .map((name) => "@" + name)
              .join(", ")}{" "}
            {typingUserIds.length === 1 ? "is" : "are"} typing…
          </p>
        )}
        <div ref={bottom} />
      </div>
      {replyingTo && (
        <div className="mb-2 flex items-center gap-2 rounded-lg border border-primary/40 bg-primary/5 px-3 py-2 text-xs">
          <div className="min-w-0 flex-1">
            <span className="font-semibold">
              {editingMessage ? "Editing message" : "Replying to message"}
            </span>
            <p className="truncate text-muted-foreground">{replyingTo.body}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setReplyingTo(null);
              setEditingMessage(null);
              setBody("");
            }}
            aria-label="Cancel reply or edit"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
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
      {recording && (
        <div className="mb-2 flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs">
          <span className="h-2 w-2 animate-pulse rounded-full bg-destructive" />
          <span className="flex-1 font-medium">
            Recording voice note · {Math.floor(recordingSeconds / 60)}:
            {String(recordingSeconds % 60).padStart(2, "0")}
          </span>
          <Button type="button" size="sm" variant="destructive" onClick={stopVoiceRecording}>
            <Square className="mr-1 h-3 w-3" />
            Stop
          </Button>
        </div>
      )}
      <footer className="sticky bottom-0 z-40 w-full shrink-0 border-t border-slate-200 bg-[#eeeeee] px-2 py-2 pb-[calc(8px+env(safe-area-inset-bottom))]">
        <form onSubmit={send} className="flex w-full min-w-0 items-center gap-1">
          <input
            ref={attachmentInput}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime,audio/mpeg,audio/wav,audio/ogg,application/pdf"
            className="hidden"
            onChange={(event) => setSelectedFile(event.target.files?.[0] ?? null)}
          />
          <button
            type="button"
            aria-label="Attach a file"
            disabled={recording || sending}
            onClick={() => attachmentInput.current?.click()}
            className="flex h-12 w-8 shrink-0 items-center justify-center text-slate-600 disabled:opacity-40"
          >
            <Paperclip className="h-7 w-7" strokeWidth={2.4} />
          </button>
          <button
            type="button"
            aria-label="Record voice note"
            disabled={recording || sending || !!selectedFile}
            onClick={() => void startVoiceRecording()}
            className="flex h-12 w-9 shrink-0 items-center justify-center text-slate-600 disabled:opacity-40"
          >
            <Mic className="h-5 w-5" strokeWidth={2.4} />
          </button>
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
              maxLength={4000}
              placeholder="Message the group…"
              className="min-w-0 h-14 flex-1 border-0 bg-transparent px-2 py-3 text-base text-slate-950 outline-none placeholder:text-slate-500 focus:ring-0"
            />
            <button
              type="button"
              aria-label="Take a photo"
              disabled={recording || sending}
              onClick={() => attachmentInput.current?.click()}
              className="flex h-12 w-8 shrink-0 items-center justify-center text-slate-600"
            >
              <Camera className="h-7 w-7" strokeWidth={2.4} />
            </button>
          </div>
          <button
            disabled={(!body.trim() && !selectedFile) || sending || recording}
            aria-label="Send group message"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#075EFF] text-white disabled:opacity-50"
          >
            <Send className="h-5 w-5" />
          </button>
        </form>
      </footer>
    </div>
  );
}
