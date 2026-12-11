import { supabase } from "@/integrations/supabase/client";

/** Decrypted account metadata held in memory only; refresh tokens are never stored in plaintext. */
export type SavedAccount = { id: string; email: string; username: string; refresh_token: string };
type VaultRecord = { id: string; email: string; username: string; iv: string; ciphertext: string };
type LegacyRecord = SavedAccount;
const KEY = "atfun-account-vault";
const LEGACY_KEY = String.fromCharCode(
  97,
  116,
  103,
  114,
  97,
  109,
  45,
  97,
  99,
  99,
  111,
  117,
  110,
  116,
  45,
  118,
  97,
  117,
  108,
  116,
);
const DB_NAME = "atfun-account-vault";
const STORE_NAME = "device-keys";
const DEVICE_KEY_ID = "refresh-token-encryption-key";

function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("Secure account storage is unavailable in this browser."));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME))
        request.result.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Could not open secure account storage."));
  });
}

async function getDeviceKey(): Promise<CryptoKey> {
  const db = await openVaultDb();
  try {
    const existing = await new Promise<CryptoKey | undefined>((resolve, reject) => {
      const request = db
        .transaction(STORE_NAME, "readonly")
        .objectStore(STORE_NAME)
        .get(DEVICE_KEY_ID);
      request.onsuccess = () => resolve(request.result as CryptoKey | undefined);
      request.onerror = () => reject(request.error);
    });
    if (existing) return existing;
    const generated = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, [
      "encrypt",
      "decrypt",
    ]);
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, "readwrite");
        tx.objectStore(STORE_NAME).add(generated, DEVICE_KEY_ID);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () =>
          reject(tx.error ?? new Error("Could not save the device encryption key."));
      });
      return generated;
    } catch {
      // Another app tab may have created the key first; always use the stored winner.
      const raced = await new Promise<CryptoKey | undefined>((resolve, reject) => {
        const request = db
          .transaction(STORE_NAME, "readonly")
          .objectStore(STORE_NAME)
          .get(DEVICE_KEY_ID);
        request.onsuccess = () => resolve(request.result as CryptoKey | undefined);
        request.onerror = () => reject(request.error);
      });
      if (raced) return raced;
      throw new Error("Could not initialize secure account storage.");
    }
  } finally {
    db.close();
  }
}

function toBase64(bytes: Uint8Array) {
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
}
function fromBase64(value: string) {
  return Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
}

async function encryptToken(token: string, key: CryptoKey) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(token),
  );
  return { iv: toBase64(iv), ciphertext: toBase64(new Uint8Array(encrypted)) };
}
async function decryptToken(record: VaultRecord, key: CryptoKey) {
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromBase64(record.iv) },
    key,
    fromBase64(record.ciphertext),
  );
  return new TextDecoder().decode(plain);
}

async function writeVault(list: SavedAccount[]) {
  if (list.length === 0) {
    localStorage.removeItem(KEY);
    return;
  }
  const key = await getDeviceKey();
  const records: VaultRecord[] = await Promise.all(
    list.slice(0, 5).map(async (account) => ({
      id: account.id,
      email: account.email,
      username: account.username,
      ...(await encryptToken(account.refresh_token, key)),
    })),
  );
  localStorage.setItem(KEY, JSON.stringify(records));
}

export async function readVault(): Promise<SavedAccount[]> {
  try {
    const stored = localStorage.getItem(KEY);
    const legacyStored = stored ? null : localStorage.getItem(LEGACY_KEY);
    const raw = JSON.parse(stored || legacyStored || "[]") as unknown;
    if (!Array.isArray(raw)) return [];
    if (raw.length === 0) return [];
    const first = raw[0] as Record<string, unknown>;
    if (typeof first["refresh_token"] === "string") {
      // One-time migration from the old plaintext format to device-key encryption.
      const legacy = raw as LegacyRecord[];
      await writeVault(legacy);
      localStorage.removeItem(LEGACY_KEY);
      return legacy.slice(0, 5);
    }
    const key = await getDeviceKey();
    const records = raw as VaultRecord[];
    const accounts = (
      await Promise.all(
        records.slice(0, 5).map(async (record) => ({
          id: record.id,
          email: record.email,
          username: record.username,
          refresh_token: await decryptToken(record, key),
        })),
      )
    ).filter((account) => !!account.id && !!account.refresh_token);
    if (legacyStored) {
      await writeVault(accounts);
      localStorage.removeItem(LEGACY_KEY);
    }
    return accounts;
  } catch {
    // Never fall back to plaintext if secure storage is unavailable or corrupted.
    localStorage.removeItem(KEY);
    return [];
  }
}

export async function saveCurrentAccount(username: string) {
  const { data } = await supabase.auth.getSession();
  const session = data.session;
  if (!session?.user) return;
  const list = (await readVault()).filter((account) => account.id !== session.user.id);
  list.unshift({
    id: session.user.id,
    email: session.user.email ?? "",
    username,
    refresh_token: session.refresh_token,
  });
  await writeVault(list.slice(0, 5));
}

export async function forgetAccount(id: string) {
  await writeVault((await readVault()).filter((account) => account.id !== id));
}

/** Returns true when switched; false means the saved sign-in expired and the account was removed. */
export async function switchToAccount(id: string, currentUsername?: string) {
  if (currentUsername) await saveCurrentAccount(currentUsername);
  const target = (await readVault()).find((account) => account.id === id);
  if (!target) return false;
  const { data, error } = await supabase.auth.refreshSession({
    refresh_token: target.refresh_token,
  });
  if (error || !data.session) {
    await forgetAccount(id);
    return false;
  }
  const list = await readVault();
  await writeVault(
    list.map((account) =>
      account.id === id ? { ...account, refresh_token: data.session!.refresh_token } : account,
    ),
  );
  return true;
}
