import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type IncomingCallSignal = {
  type?: string;
  callId?: string;
  from?: string;
  to?: string;
  mode?: "audio" | "video";
};

export function IncomingCallAlerts({ userId }: { userId: string }) {
  const navigate = useNavigate();

  useEffect(() => {
    const channel = supabase.channel("atfun-call-alerts-" + userId, {
      config: { broadcast: { self: false } },
    });
    channel
      .on("broadcast", { event: "call-signal" }, ({ payload }) => {
        const signal = payload as IncomingCallSignal;
        if (
          signal?.type !== "invite" ||
          signal.to !== userId ||
          !signal.callId ||
          !signal.from
        ) return;

        const enabled = localStorage.getItem("atfun_call_alerts_" + userId) === "true";
        if (!enabled) return;

        localStorage.setItem("atfun_pending_call_" + userId, JSON.stringify(signal));\n        const title = signal.mode === "video" ? "Incoming video call" : "Incoming audio call";
        const body = "Someone is calling you on ATFUN. Open ATFUN to answer.";
        if (document.visibilityState === "visible") {
          toast(title, {
            description: body,
            action: {
              label: "OPEN CALLS",
              onClick: () => void navigate({ to: "/calls" }),
            },
          });
          return;
        }

        if ("Notification" in window && Notification.permission === "granted") {
          const notification = new Notification(title, {
            body,
            tag: "atfun-call-" + signal.callId,
            icon: "/atfun-emblem.svg",
            requireInteraction: true,
          });
          notification.onclick = () => {
            window.focus();
            void navigate({ to: "/calls" });
            notification.close();
          };
        }
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [navigate, userId]);

  return null;
}
