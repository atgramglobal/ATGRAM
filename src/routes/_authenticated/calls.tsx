import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Phone, Video, Mic, MicOff, VideoOff, PhoneOff, Search, UserRound } from "lucide-react";
import { ChatsHubNav } from "@/components/ChatsHubNav";
import { UserAvatar } from "@/components/UserAvatar";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

type Contact = {
  id: string;
  username: string;
  display_name?: string | null;
  avatar_url?: string | null;
};
type Signal = {
  type: "invite" | "answer" | "ice" | "decline" | "end";
  callId: string;
  from: string;
  to: string;
  mode?: "audio" | "video";
  sdp?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
};

export const Route = createFileRoute("/_authenticated/calls")({
  head: () => ({
    meta: [
      { title: "Calls — ATFUN" },
      { name: "description", content: "Make audio and video calls on ATFUN." },
      { property: "og:title", content: "Audio & Video Calls — ATFUN" },
      { property: "og:description", content: "Make audio and video calls on ATFUN." },
    ],
  }),
  component: Calls,
});

function Calls() {
  const { userId } = Route.useRouteContext();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [search, setSearch] = useState("");
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [signalReady, setSignalReady] = useState(false);
  const [incoming, setIncoming] = useState<Signal | null>(null);
  const [activeContact, setActiveContact] = useState<Contact | null>(null);
  const [mode, setMode] = useState<"audio" | "video">("audio");
  const [calling, setCalling] = useState(false);
  const [connected, setConnected] = useState(false);
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [error, setError] = useState("");
  const [callHistory, setCallHistory] = useState<Tables<"call_history">[]>([]);
  const [historyProfiles, setHistoryProfiles] = useState<Record<string, Contact>>({});
  const [alertsEnabled, setAlertsEnabled] = useState(false);
  const callStartedAt = useRef<number | null>(null);
  const localVideo = useRef<HTMLVideoElement>(null);
  const remoteVideo = useRef<HTMLVideoElement>(null);
  const remoteAudio = useRef<HTMLAudioElement>(null);
  const localStream = useRef<MediaStream | null>(null);
  const peer = useRef<RTCPeerConnection | null>(null);
  const signalChannel = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const currentCall = useRef<{ id: string; peerId: string; mode: "audio" | "video" } | null>(null);
  const pendingCandidates = useRef<RTCIceCandidateInit[]>([]);
  const contactsRef = useRef<Contact[]>([]);

  useEffect(() => {
    contactsRef.current = contacts;
  }, [contacts]);
  useEffect(() => {
    let active = true;
    async function loadHistory() {
      const { data, error: historyError } = await supabase
        .from("call_history")
        .select(
          "id,caller_id,receiver_id,call_type,status,created_at,answered_at,ended_at,duration_seconds",
        )
        .or("caller_id.eq." + userId + ",receiver_id.eq." + userId)
        .order("created_at", { ascending: false })
        .limit(20);
      if (!active) return;
      if (historyError) {
        setCallHistory([]);
        return;
      }
      const rows = data ?? [];
      setCallHistory(rows);
      const peerIds = [
        ...new Set(
          rows.map((row: any) => (row.caller_id === userId ? row.receiver_id : row.caller_id)),
        ),
      ];
      if (!peerIds.length) {
        setHistoryProfiles({});
        return;
      }
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id,username,display_name,avatar_url")
        .in("id", peerIds);
      if (!active) return;
      setHistoryProfiles(
        Object.fromEntries((profiles ?? []).map((profile: any) => [profile.id, profile])),
      );
    }
    void loadHistory();
    const channel = supabase
      .channel("atfun-call-history-" + userId)
      .on("postgres_changes", { event: "*", schema: "public", table: "call_history" }, () => {
        void loadHistory();
      })
      .subscribe();
    return () => {
      active = false;
      void supabase.removeChannel(channel);
    };
  }, [userId]);

  useEffect(() => {
    setAlertsEnabled(localStorage.getItem("atfun_call_alerts_" + userId) === "true");
  }, [userId]);

  async function toggleCallAlerts() {
    if (alertsEnabled) {
      localStorage.removeItem("atfun_call_alerts_" + userId);
      setAlertsEnabled(false);
      toast.success("Incoming call alerts turned off.");
      return;
    }
    if (!("Notification" in window)) {
      toast.error("This browser does not support notifications.");
      return;
    }
    const permission =
      Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    if (permission !== "granted") {
      toast.error("Allow notifications in your browser settings to receive call alerts.");
      return;
    }
    localStorage.setItem("atfun_call_alerts_" + userId, "true");
    setAlertsEnabled(true);
    toast.success("Incoming call alerts enabled while ATFUN is open.");
  }

  useEffect(() => {
    if (!contacts.length || currentCall.current) return;
    const key = "atfun_pending_call_" + userId;
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return;
      const invitation = JSON.parse(raw) as Signal;
      if (
        invitation.type !== "invite" ||
        invitation.to !== userId ||
        !invitation.callId ||
        !invitation.from ||
        !invitation.sdp
      ) {
        localStorage.removeItem(key);
        return;
      }
      const caller = contacts.find((contact) => contact.id === invitation.from);
      if (!caller) return;
      currentCall.current = {
        id: invitation.callId,
        peerId: invitation.from,
        mode: invitation.mode ?? "audio",
      };
      callStartedAt.current = Date.now();
      setActiveContact(caller);
      setMode(invitation.mode ?? "audio");
      setIncoming(invitation);
      setCalling(true);
      localStorage.removeItem(key);
    } catch {
      localStorage.removeItem(key);
    }
  }, [contacts, userId]);

  useEffect(() => {
    let mounted = true;
    void (async () => {
      const { data, error: loadError } = await supabase
        .from("profiles")
        .select("id,username,display_name,avatar_url")
        .neq("id", userId)
        .order("username")
        .limit(500);
      if (!mounted) return;
      if (loadError) toast.error("Your contacts could not be loaded.");
      setContacts((data ?? []) as Contact[]);
      setLoadingContacts(false);
    })();
    return () => {
      mounted = false;
    };
  }, [userId]);

  function sendSignal(message: Omit<Signal, "from">) {
    const channel = signalChannel.current;
    if (!channel || !signalReady)
      throw new Error("Call service is connecting. Please try again in a moment.");
    return channel.send({
      type: "broadcast",
      event: "call-signal",
      payload: { ...message, from: userId },
    });
  }

  async function prepareMedia(callMode: "audio" | "video") {
    if (!navigator.mediaDevices?.getUserMedia || typeof RTCPeerConnection === "undefined") {
      throw new Error("This browser does not support internet calls.");
    }
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: callMode === "video" ? { facingMode: "user" } : false,
    });
    localStream.current = stream;
    if (localVideo.current) localVideo.current.srcObject = stream;
  }

  function createPeer(peerId: string, callId: string, callMode: "audio" | "video") {
    // Keep public STUN as a baseline and add TURN when deployment secrets are configured.
    // TURN is important for callers behind carrier-grade NATs and restrictive Wi-Fi.
    const turnUrls = (import.meta.env["VITE_TURN_URLS"] ?? "")
      .split(",")
      .map((url: string) => url.trim())
      .filter(Boolean);
    const iceServers: RTCIceServer[] = [
      { urls: "stun:stun.l.google.com:19302" },
      ...(turnUrls.length
        ? [
            {
              urls: turnUrls,
              username: import.meta.env["VITE_TURN_USERNAME"],
              credential: import.meta.env["VITE_TURN_CREDENTIAL"],
            },
          ]
        : []),
    ];
    const connection = new RTCPeerConnection({ iceServers });
    peer.current = connection;
    const stream = localStream.current;
    stream?.getTracks().forEach((track) => connection.addTrack(track, stream));
    connection.ontrack = (event) => {
      const remote = event.streams[0];
      if (remoteVideo.current) remoteVideo.current.srcObject = remote ?? null;
      if (remoteAudio.current) remoteAudio.current.srcObject = remote ?? null;
    };
    connection.onicecandidate = (event) => {
      if (event.candidate) {
        void sendSignal({
          type: "ice",
          callId,
          to: peerId,
          mode: callMode,
          candidate: event.candidate.toJSON(),
        });
      }
    };
    connection.oniceconnectionstatechange = () => {
      if (connection.iceConnectionState === "failed") {
        setConnected(false);
        setError(
          turnUrls.length
            ? "The network could not establish a media path. Check the TURN server configuration."
            : "The network blocked a direct connection. Configure TURN relay credentials to improve connectivity.",
        );
      }
    };
    connection.onconnectionstatechange = () => {
      if (connection.connectionState === "connected") {
        setConnected(true);
        setError("");
      }
      if (["failed", "disconnected"].includes(connection.connectionState)) {
        setConnected(false);
        setError("The call connection was interrupted. Trying to recover…");
      }
      if (connection.connectionState === "closed") setConnected(false);
    };
    return connection;
  }

  async function flushCandidates(connection: RTCPeerConnection) {
    const candidates = pendingCandidates.current;
    pendingCandidates.current = [];
    for (const candidate of candidates) {
      try {
        await connection.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {
        /* Ignore stale ICE candidates from a replaced call. */
      }
    }
  }

  function cleanupCall() {
    peer.current?.close();
    peer.current = null;
    localStream.current?.getTracks().forEach((track) => track.stop());
    localStream.current = null;
    if (localVideo.current) localVideo.current.srcObject = null;
    if (remoteVideo.current) remoteVideo.current.srcObject = null;
    if (remoteAudio.current) remoteAudio.current.srcObject = null;
    currentCall.current = null;
    pendingCandidates.current = [];
    setIncoming(null);
    setActiveContact(null);
    setCalling(false);
    setConnected(false);
    setMuted(false);
    setCameraOff(false);
    setError("");
  }

  useEffect(() => {
    const channel = supabase.channel("atfun-call-user-" + userId, {
      config: { broadcast: { self: false } },
    });
    signalChannel.current = channel;
    channel
      .on("broadcast", { event: "call-signal" }, async ({ payload }) => {
        const signal = payload as Signal;
        if (!signal?.callId || signal.to !== userId || signal.from === userId) return;
        try {
          if (signal.type === "invite") {
            if (currentCall.current) {
              void channel.send({
                type: "broadcast",
                event: "call-signal",
                payload: {
                  type: "decline",
                  callId: signal.callId,
                  from: userId,
                  to: signal.from,
                },
              });
              return;
            }
            const caller = contactsRef.current.find((item) => item.id === signal.from);
            if (!caller || !signal.sdp) return;
            currentCall.current = {
              id: signal.callId,
              peerId: signal.from,
              mode: signal.mode ?? "audio",
            };
            setActiveContact(caller);
            setMode(signal.mode ?? "audio");
            setIncoming(signal);
            setCalling(true);
          } else if (signal.type === "answer" && currentCall.current?.id === signal.callId) {
            if (!peer.current || !signal.sdp) return;
            await peer.current.setRemoteDescription(new RTCSessionDescription(signal.sdp));
            await flushCandidates(peer.current);
          } else if (
            signal.type === "ice" &&
            currentCall.current?.id === signal.callId &&
            signal.candidate
          ) {
            if (peer.current?.remoteDescription) {
              await peer.current.addIceCandidate(new RTCIceCandidate(signal.candidate));
            } else {
              pendingCandidates.current.push(signal.candidate);
            }
          } else if (signal.type === "decline" && currentCall.current?.id === signal.callId) {
            cleanupCall();
            toast.info("The call was declined.");
          } else if (signal.type === "end" && currentCall.current?.id === signal.callId) {
            cleanupCall();
            toast.info("The other person ended the call.");
          }
        } catch (signalError) {
          cleanupCall();
          toast.error(
            signalError instanceof Error ? signalError.message : "Call signalling failed.",
          );
        }
      })
      .subscribe((status) => {
        setSignalReady(status === "SUBSCRIBED");
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setError("Call service is unavailable. Check your connection and try again.");
        }
      });
    return () => {
      cleanupCall();
      signalChannel.current = null;
      void supabase.removeChannel(channel);
    };
    // The channel is intentionally bound to the signed-in user's lifetime.
  }, [userId]);

  async function startCall(contact: Contact, callMode: "audio" | "video") {
    if (currentCall.current || !signalReady) return;
    setError("");
    const callId = crypto.randomUUID();
    currentCall.current = { id: callId, peerId: contact.id, mode: callMode };
    callStartedAt.current = Date.now();
    setActiveContact(contact);
    setMode(callMode);
    setCalling(true);
    try {
      await prepareMedia(callMode);
      const connection = createPeer(contact.id, callId, callMode);
      const { error: historyInsertError } = await supabase.from("call_history").insert({
        id: callId,
        caller_id: userId,
        receiver_id: contact.id,
        call_type: callMode,
        status: "ringing",
      });
      if (historyInsertError)
        toast.error("Call history could not be saved. Apply the latest database migration.");
      const offer = await connection.createOffer();
      await connection.setLocalDescription(offer);
      const sdp = connection.localDescription?.toJSON();
      await sendSignal({
        type: "invite",
        callId,
        to: contact.id,
        mode: callMode,
        ...(sdp ? { sdp } : {}),
      });
    } catch (callError) {
      cleanupCall();
      const name = callError instanceof Error ? callError.name : "";
      const message =
        name === "NotAllowedError"
          ? "Allow microphone and camera access to make a call."
          : callError instanceof Error
            ? callError.message
            : "Could not start the call.";
      setError(message);
      toast.error(message);
    }
  }

  async function acceptCall() {
    const invitation = incoming;
    if (!invitation || !activeContact || !invitation.sdp) return;
    try {
      await prepareMedia(invitation.mode ?? "audio");
      const connection = createPeer(invitation.from, invitation.callId, invitation.mode ?? "audio");
      await connection.setRemoteDescription(new RTCSessionDescription(invitation.sdp));
      await flushCandidates(connection);
      const answer = await connection.createAnswer();
      await connection.setLocalDescription(answer);
      const sdp = connection.localDescription?.toJSON();
      await sendSignal({
        type: "answer",
        callId: invitation.callId,
        to: invitation.from,
        ...(sdp ? { sdp } : {}),
      });
      void supabase
        .from("call_history")
        .update({ status: "answered", answered_at: new Date().toISOString() })
        .eq("id", invitation.callId);
      setIncoming(null);
    } catch (callError) {
      cleanupCall();
      const message = callError instanceof Error ? callError.message : "Could not answer the call.";
      setError(message);
      toast.error(message);
    }
  }

  function endCall() {
    const active = currentCall.current;
    if (active) {
      void sendSignal({
        type: incoming ? "decline" : "end",
        callId: active.id,
        to: active.peerId,
      });
      const endedAt = new Date().toISOString();
      const duration = callStartedAt.current
        ? Math.max(0, Math.floor((Date.now() - callStartedAt.current) / 1000))
        : 0;
      void supabase
        .from("call_history")
        .update({
          status: incoming ? "declined" : connected ? "completed" : "failed",
          ended_at: endedAt,
          duration_seconds: duration,
        })
        .eq("id", active.id);
    }
    cleanupCall();
  }

  function toggleMute() {
    const track = localStream.current?.getAudioTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setMuted(!track.enabled);
    }
  }

  function toggleCamera() {
    const track = localStream.current?.getVideoTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setCameraOff(!track.enabled);
    }
  }

  const visibleContacts = contacts.filter((contact) =>
    (contact.username + " " + (contact.display_name ?? ""))
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );

  return (
    <div className="min-h-[calc(100dvh-58px)] space-y-4 px-3 pb-[calc(80px+env(safe-area-inset-bottom))] pt-4 md:px-0">
      <ChatsHubNav title="CALLS" icon={Phone} />
      <header className="space-y-1">
        <h2 className="text-xl font-extrabold">Call someone</h2>
        <p className="text-sm text-muted-foreground">
          Choose a contact and start an audio or video call.
        </p>
        <Button variant="outline" size="sm" onClick={() => void toggleCallAlerts()}>
          {alertsEnabled ? "Turn off incoming call alerts" : "Enable incoming call alerts"}
        </Button>
      </header>

      {(calling || activeContact) && (
        <section className="space-y-4 rounded-2xl border-2 border-ink bg-card p-4 shadow-pop">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              {activeContact && <UserAvatar profile={activeContact as any} size={48} ring />}
              <div>
                <p className="font-extrabold">
                  {activeContact?.display_name || activeContact?.username}
                </p>
                <p className="text-xs text-muted-foreground">
                  {incoming ? "Incoming " : connected ? "Connected · " : "Calling · "}
                  {mode === "video" ? "Video call" : "Audio call"}
                </p>
              </div>
            </div>
            <span
              className={
                connected ? "text-xs font-bold text-green-600" : "text-xs font-bold text-primary"
              }
            >
              {connected ? "LIVE" : incoming ? "INCOMING" : "RINGING"}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <video
              ref={remoteVideo}
              autoPlay
              playsInline
              className={
                mode === "video"
                  ? "col-span-2 aspect-video w-full rounded-xl bg-black object-cover"
                  : "hidden"
              }
            />
            <video
              ref={localVideo}
              autoPlay
              muted
              playsInline
              className={
                mode === "video" ? "aspect-video w-full rounded-xl bg-black object-cover" : "hidden"
              }
            />
            <audio ref={remoteAudio} autoPlay />
          </div>
          {error && (
            <p role="alert" className="text-sm font-semibold text-destructive">
              {error}
            </p>
          )}
          {incoming ? (
            <div className="flex justify-center gap-3">
              <Button onClick={() => void acceptCall()}>
                <Phone className="mr-2 h-4 w-4" /> Answer
              </Button>
              <Button variant="destructive" onClick={endCall}>
                <PhoneOff className="mr-2 h-4 w-4" /> Decline
              </Button>
            </div>
          ) : (
            <div className="flex justify-center gap-3">
              <Button
                variant="outline"
                size="icon"
                onClick={toggleMute}
                aria-label={muted ? "Unmute microphone" : "Mute microphone"}
              >
                {muted ? <MicOff /> : <Mic />}
              </Button>
              {mode === "video" && (
                <Button
                  variant="outline"
                  size="icon"
                  onClick={toggleCamera}
                  aria-label={cameraOff ? "Turn camera on" : "Turn camera off"}
                >
                  {cameraOff ? <VideoOff /> : <Video />}
                </Button>
              )}
              <Button variant="destructive" onClick={endCall}>
                <PhoneOff className="mr-2 h-4 w-4" /> End call
              </Button>
            </div>
          )}
        </section>
      )}

      {!calling && (
        <>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search people"
              aria-label="Search people to call"
              className="h-11 w-full rounded-xl border-2 border-ink bg-card pl-10 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>
          <section className="space-y-2">
            <h3 className="font-bold">Contacts</h3>
            {!signalReady && (
              <p className="text-xs text-muted-foreground">Connecting call service…</p>
            )}
            {loadingContacts && <p className="text-sm text-muted-foreground">Loading contacts…</p>}
            {!loadingContacts && visibleContacts.length === 0 && (
              <p className="rounded-xl border border-ink/30 p-5 text-center text-sm text-muted-foreground">
                No people found.
              </p>
            )}
            {visibleContacts.map((contact) => (
              <article
                key={contact.id}
                className="flex items-center gap-3 rounded-xl border-2 border-ink bg-card p-3"
              >
                {contact.avatar_url ? (
                  <UserAvatar profile={contact as any} size={44} />
                ) : (
                  <span className="grid size-11 place-items-center rounded-full bg-primary/10 text-primary">
                    <UserRound />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{contact.display_name || contact.username}</p>
                  <p className="truncate text-xs text-muted-foreground">@{contact.username}</p>
                </div>
                <Button
                  size="icon"
                  variant="outline"
                  disabled={!signalReady}
                  aria-label={"Audio call " + contact.username}
                  onClick={() => void startCall(contact, "audio")}
                >
                  <Phone className="h-4 w-4" />
                </Button>
                <Button
                  size="icon"
                  disabled={!signalReady}
                  aria-label={"Video call " + contact.username}
                  onClick={() => void startCall(contact, "video")}
                >
                  <Video className="h-4 w-4" />
                </Button>
              </article>
            ))}
          </section>
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold">Recent calls</h3>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={async () => {
                  const { data, error: refreshError } = await supabase
                    .from("call_history")
                    .select(
                      "id,caller_id,receiver_id,call_type,status,created_at,answered_at,ended_at,duration_seconds",
                    )
                    .or("caller_id.eq." + userId + ",receiver_id.eq." + userId)
                    .order("created_at", { ascending: false })
                    .limit(20);
                  if (refreshError) {
                    toast.error("Call history could not be refreshed.");
                    return;
                  }
                  const rows = data ?? [];
                  setCallHistory(rows);
                  const ids = [
                    ...new Set(
                      rows.map((row) =>
                        row.caller_id === userId ? row.receiver_id : row.caller_id,
                      ),
                    ),
                  ];
                  if (ids.length) {
                    const { data: profiles } = await supabase
                      .from("profiles")
                      .select("id,username,display_name,avatar_url")
                      .in("id", ids);
                    setHistoryProfiles(
                      Object.fromEntries((profiles ?? []).map((profile) => [profile.id, profile])),
                    );
                  }
                }}
              >
                Refresh
              </Button>
            </div>
            {callHistory.length === 0 ? (
              <p className="rounded-xl border border-ink/30 p-4 text-center text-sm text-muted-foreground">
                Your recent calls will appear here.
              </p>
            ) : (
              callHistory.map((item) => {
                const peerId = item.caller_id === userId ? item.receiver_id : item.caller_id;
                const contact = historyProfiles[peerId];
                return (
                  <article
                    key={item.id}
                    className="flex items-center gap-3 rounded-xl border border-ink/30 bg-card p-3"
                  >
                    {contact ? (
                      <UserAvatar profile={contact as any} size={42} />
                    ) : (
                      <span className="grid size-10 place-items-center rounded-full bg-primary/10">
                        <UserRound />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">
                        {contact?.display_name || contact?.username || "ATFUN user"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {item.call_type === "video" ? "Video" : "Audio"} ·{" "}
                        {String(item.status).replaceAll("_", " ")} ·{" "}
                        {new Date(item.created_at).toLocaleString()}
                      </p>
                    </div>
                    {contact && (
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        aria-label={"Call " + contact.username}
                        disabled={!signalReady || calling}
                        onClick={() =>
                          void startCall(contact, item.call_type === "video" ? "video" : "audio")
                        }
                      >
                        <Phone className="h-4 w-4" />
                      </Button>
                    )}
                  </article>
                );
              })
            )}
          </section>
        </>
      )}
      <p className="text-xs text-muted-foreground">
        Calls require both people to be online with ATFUN open and microphone/camera permission
        enabled. For better connectivity across mobile networks and restrictive Wi-Fi, configure
        VITE_TURN_URLS, VITE_TURN_USERNAME and VITE_TURN_CREDENTIAL in the deployment environment.
      </p>
    </div>
  );
}
