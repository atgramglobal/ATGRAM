import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Plus, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  forgetAccount,
  readVault,
  saveCurrentAccount,
  switchToAccount,
  type SavedAccount,
} from "@/lib/account-vault";
import { UserAvatar } from "@/components/UserAvatar";
import { Dialog, DialogContent, DialogTitle } from "./ui/dialog";

type AccountProfile = {
  id: string;
  username: string;
  display_name: string | null;
  avatar_url: string | null;
};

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
  const [profiles, setProfiles] = useState<AccountProfile[]>([]);
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  const navigate = useNavigate();

  useEffect(() => {
    if (!username) return;

    // Keep the encrypted vault in sync whenever Supabase rotates this account's
    // refresh token. Otherwise, a saved token can become stale while the account
    // is active and the next account switch will unexpectedly require a login.
    const saveLatestSession = () => {
      void saveCurrentAccount(username).catch(() =>
        toast.error("Secure account switching is unavailable on this device."),
      );
    };

    saveLatestSession();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED" || event === "USER_UPDATED") {
        // Only save this component's account. A target account emits TOKEN_REFRESHED
        // during switching, before this component has been unmounted.
        window.setTimeout(() => {
          void supabase.auth.getSession().then(({ data }) => {
            if (data.session?.user.id === meId) saveLatestSession();
          });
        }, 0);
      }
    });

    return () => subscription.unsubscribe();
  }, [username, meId]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void (async () => {
      const saved = await readVault();
      if (cancelled) return;
      setList(saved);
      if (saved.length === 0) {
        setProfiles([]);
        return;
      }
      const { data, error } = await supabase
        .from("profiles")
        .select("id, username, display_name, avatar_url")
        .in(
          "id",
          saved.map((account) => account.id),
        );
      if (cancelled) return;
      if (error) {
        toast.error("Could not load account profiles.");
        setProfiles([]);
      } else setProfiles((data ?? []) as AccountProfile[]);
    })();
    return () => {
      cancelled = true;
    };
  }, [open]);

  async function resetTo(path: "/feed" | "/auth") {
    await qc.cancelQueries();
    qc.clear();
    setOpen(false);
    await navigate({ to: path, replace: true });
  }

  async function pick(id: string) {
    if (id === meId) return setOpen(false);
    if (busy) return;
    setBusy(true);
    try {
      const ok = await switchToAccount(id, username);
      if (!ok) {
        setList(await readVault());
        toast.error("That sign-in expired. Please sign in to it again.");
        setBusy(false);
        return;
      }
      await resetTo("/feed");
    } catch (error) {
      toast.error((error as Error).message || "Could not switch accounts securely.");
      setBusy(false);
    }
  }

  async function addAccount() {
    if (busy) return;
    setBusy(true);
    try {
      if (username) await saveCurrentAccount(username);
      await supabase.auth.signOut({ scope: "local" });
      await resetTo("/auth");
    } catch (error) {
      toast.error((error as Error).message || "Could not save this account securely.");
      setBusy(false);
    }
  }

  async function removeAccount(id: string) {
    try {
      await forgetAccount(id);
      const saved = await readVault();
      setList(saved);
      setProfiles((current) => current.filter((profile) => profile.id !== id));
    } catch (error) {
      toast.error((error as Error).message || "Could not remove this saved account.");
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
        <Users className="h-6 w-6 stroke-[2.8]" />
        {withLabel && " Switch account"}
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="!fixed !inset-0 !left-0 !top-0 !z-[200] !flex !h-[100dvh] !w-full !max-w-none !translate-x-0 !translate-y-0 !flex-col !gap-0 !overflow-hidden !rounded-none !border-0 !bg-background !p-0">
          <DialogTitle className="sr-only">Switch account</DialogTitle>
          <header className="fixed inset-x-0 top-0 z-[202] flex h-[calc(56px+env(safe-area-inset-top))] items-end bg-[#0878ed] px-3 pb-2 text-white">
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Back"
              className="flex h-10 w-10 items-center justify-center"
            >
              <ArrowLeft className="h-6 w-6 stroke-[3]" />
            </button>
            <h1 className="flex-1 pr-10 text-center text-base font-black tracking-wide">
              SWITCH ACCOUNT
            </h1>
          </header>
          <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-8 pt-[calc(72px+env(safe-area-inset-top))]">
            <div className="mx-auto w-full max-w-xl">
              {list.map((account) => {
                const profile = profiles.find((item) => item.id === account.id);
                const current = account.id === meId;
                const avatarProfile = profile ?? {
                  id: account.id,
                  username: account.username,
                  display_name: account.username,
                  avatar_url: null,
                };
                return (
                  <div
                    key={account.id}
                    className={
                      current
                        ? "mb-3 flex min-h-[88px] items-center gap-4 rounded-xl border-2 border-[#0878ed] px-3 py-3"
                        : "mb-3 flex min-h-[88px] items-center gap-4 px-3 py-3"
                    }
                  >
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void pick(account.id)}
                      className="flex min-w-0 flex-1 items-center gap-4 text-left disabled:opacity-60"
                    >
                      <UserAvatar profile={avatarProfile as never} size={58} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-base font-extrabold">
                          {profile?.display_name || account.username}
                        </span>
                        <span className="mt-0.5 block truncate text-sm font-semibold text-muted-foreground">
                          @{profile?.username || account.username}
                        </span>
                      </span>
                    </button>
                    {!current && (
                      <button
                        type="button"
                        disabled={busy}
                        aria-label={`Remove @${account.username} from this device`}
                        onClick={() => void removeAccount(account.id)}
                        className="px-2 py-2 text-xs font-bold text-muted-foreground"
                      >
                        REMOVE
                      </button>
                    )}
                  </div>
                );
              })}
              {list.length === 0 && (
                <p className="py-8 text-center text-sm font-semibold text-muted-foreground">
                  No saved accounts yet.
                </p>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={() => void addAccount()}
                className="mt-5 flex min-h-14 w-full items-center justify-center gap-2 bg-[#0878ed] px-4 text-base font-black text-white disabled:opacity-60"
              >
                <Plus className="h-6 w-6 stroke-[3]" />
                ADD ACCOUNTS
              </button>
              <p className="mt-3 text-center text-xs text-muted-foreground">
                Up to 5 accounts can be remembered securely on this device.
              </p>
            </div>
          </main>
          <footer
            aria-label="Bottom navigation"
            className="fixed inset-x-0 bottom-0 z-[202] h-[calc(56px+env(safe-area-inset-bottom))] bg-[#0878ed]"
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
