import { supabase } from "@/integrations/supabase/client";

/** Saved sign-ins on this device, so people can switch accounts without typing passwords again. */
export type SavedAccount = { id: string; email: string; username: string; refresh_token: string };
const KEY = "atgram-account-vault";

export function readVault(): SavedAccount[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch { return []; }
}
function writeVault(list: SavedAccount[]) { localStorage.setItem(KEY, JSON.stringify(list)); }

export async function saveCurrentAccount(username: string) {
  const { data } = await supabase.auth.getSession();
  const s = data.session;
  if (!s?.user) return;
  const list = readVault().filter((a) => a.id !== s.user.id);
  list.unshift({ id: s.user.id, email: s.user.email ?? "", username, refresh_token: s.refresh_token });
  writeVault(list.slice(0, 5));
}

export function forgetAccount(id: string) { writeVault(readVault().filter((a) => a.id !== id)); }

/** Returns true when switched; false means the saved sign-in expired and the account was removed. */
export async function switchToAccount(id: string, currentUsername?: string) {
  if (currentUsername) await saveCurrentAccount(currentUsername);
  const target = readVault().find((a) => a.id === id);
  if (!target) return false;
  const { data, error } = await supabase.auth.refreshSession({ refresh_token: target.refresh_token });
  if (error || !data.session) { forgetAccount(id); return false; }
  const list = readVault().map((a) => (a.id === id ? { ...a, refresh_token: data.session!.refresh_token } : a));
  writeVault(list);
  return true;
}
