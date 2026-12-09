import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Users, Plus, X, Check } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  forgetAccount,
  readVault,
  saveCurrentAccount,
  switchToAccount,
  type SavedAccount,
} from "@/lib/account-vault";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";

export function AccountSwitcher({
  meId,
  username,
  className,
  withLabel,
}: {
  meId: string;
  username?: string | undefined;
  className?: string;
  withLabel?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [list, setList] = useState<SavedAccount[]>([]);
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  const navigate = useNavigate();

  useEffect(() => {
    if (username)
      void saveCurrentAccount(username).catch(() =>
        toast.error("Secure account switching is unavailable on this device."),
      );
  }, [username, meId]);
  useEffect(() => {
    if (open) void readVault().then(setList);
  }, [open]);

  async function resetTo(path: "/feed" | "/auth") {
    await qc.cancelQueries();
    qc.clear();
    setOpen(false);
    navigate({ to: path, replace: true });
  }

  async function pick(id: string) {
    if (id === meId) return setOpen(false);
    setBusy(true);
    try {
      const ok = await switchToAccount(id, username);
      setBusy(false);
      if (!ok) {
        setList(await readVault());
        toast.error("That sign-in expired. Please sign in to it again.");
        return;
      }
      await resetTo("/feed");
    } catch (error) {
      setBusy(false);
      toast.error((error as Error).message || "Could not switch accounts securely.");
    }
  }

  async function addAccount() {
    try {
      if (username) await saveCurrentAccount(username);
      await supabase.auth.signOut({ scope: "local" });
      await resetTo("/auth");
    } catch (error) {
      toast.error((error as Error).message || "Could not save this account securely.");
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={className}
        aria-label="Switch account"
      >
        <Users className="h-6 w-6" />
        {withLabel && " Switch account"}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Switch account</DialogTitle>
          </DialogHeader>
          <ul className="space-y-2">
            {list.map((a) => (
              <li key={a.id} className="flex items-center gap-2 rounded-xl border-2 border-ink p-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => pick(a.id)}
                  className="flex flex-1 items-center gap-2 text-left"
                >
                  <span className="font-bold">@{a.username}</span>
                  <span className="truncate text-xs text-muted-foreground">{a.email}</span>
                  {a.id === meId && (
                    <Check className="ml-auto h-4 w-4 text-primary" aria-label="Current account" />
                  )}
                </button>
                {a.id !== meId && (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove @${a.username} from this device`}
                    onClick={async () => {
                      try {
                        await forgetAccount(a.id);
                        setList(await readVault());
                      } catch (error) {
                        toast.error(
                          (error as Error).message || "Could not remove this saved account.",
                        );
                      }
                    }}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </li>
            ))}
          </ul>
          <Button variant="outline" onClick={addAccount}>
            <Plus className="h-4 w-4" /> Add another account
          </Button>
          <p className="text-xs text-muted-foreground">
            Up to 5 accounts are remembered on this device only.
          </p>
        </DialogContent>
      </Dialog>
    </>
  );
}
