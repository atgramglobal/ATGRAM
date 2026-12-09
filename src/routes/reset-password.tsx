import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Set a new password — ATFUN" },
      { name: "description", content: "Choose a new password for your ATFUN account." },
      { property: "og:title", content: "Set a new password — ATFUN" },
      { property: "og:description", content: "Choose a new password for your ATFUN account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Password updated");
    navigate({ to: "/feed" });
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <form
        onSubmit={submit}
        className="w-full max-w-sm space-y-4 rounded-3xl border-2 border-ink bg-card p-7 shadow-pop-lg"
      >
        <h1 className="text-2xl font-extrabold">New password</h1>
        <input
          type="password"
          minLength={6}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="New password"
          className="w-full rounded-xl border-2 border-ink px-4 py-3 outline-none focus:border-primary"
        />
        <Button variant="pop" className="h-12 w-full" disabled={busy}>
          Save password
        </Button>
      </form>
    </div>
  );
}
