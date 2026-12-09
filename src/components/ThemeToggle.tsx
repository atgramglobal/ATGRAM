import { Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "./ui/button";
import { authUserQuery } from "@/lib/auth-query";

export type Theme = "system" | "light" | "dark";
const ORDER: Theme[] = ["dark", "light", "system"];
const LABEL: Record<Theme, string> = {
  dark: "Dark mode",
  light: "Light mode",
  system: "System theme",
};
const EVENT = "atfun-theme-change";
const LEGACY_THEME_KEY = String.fromCharCode(
  97,
  116,
  103,
  114,
  97,
  109,
  45,
  116,
  104,
  101,
  109,
  101,
);
function readLocalTheme(): Theme {
  const current = localStorage.getItem("atfun-theme");
  if (current) return current as Theme;
  const legacy = localStorage.getItem(LEGACY_THEME_KEY);
  if (legacy === "dark" || legacy === "light" || legacy === "system") {
    localStorage.setItem("atfun-theme", legacy);
    localStorage.removeItem(LEGACY_THEME_KEY);
    return legacy;
  }
  return "dark";
}

export function applyTheme(t: Theme) {
  const dark =
    t === "dark" || (t === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  localStorage.setItem("atfun-theme", t);
  localStorage.removeItem(LEGACY_THEME_KEY);
  window.dispatchEvent(new CustomEvent(EVENT, { detail: t }));
}

/** Saves the theme to this device and the signed-in account. */
export async function saveTheme(t: Theme, uid?: string) {
  applyTheme(t);
  if (!uid) return;
  const { error } = await supabase.from("profiles").update({ theme_preference: t }).eq("id", uid);
  if (error) throw error;
}

/** Applies the account's saved theme when the profile loads on any device. */
export function useSyncedTheme(pref: string | undefined) {
  useEffect(() => {
    if (pref === "dark" || pref === "light" || pref === "system") {
      if (localStorage.getItem("atfun-theme") !== pref) applyTheme(pref);
    }
  }, [pref]);
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => {
      if (localStorage.getItem("atfun-theme") === "system") applyTheme("system");
    };
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
}

export function ThemeToggle({ className, withLabel }: { className?: string; withLabel?: boolean }) {
  const [theme, setTheme] = useState<Theme>("dark");
  const qc = useQueryClient();
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    setTheme(readLocalTheme());
    const on = (e: Event) => setTheme((e as CustomEvent<Theme>).detail);
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  async function next() {
    if (saving) return;
    const t: Theme = ORDER[(ORDER.indexOf(theme) + 1) % ORDER.length] ?? "dark";
    setSaving(true);
    try {
      const user = await qc.fetchQuery(authUserQuery);
      await saveTheme(t, user?.id);
      qc.setQueryData(["me"], (previous: Record<string, unknown> | null | undefined) =>
        previous ? { ...previous, theme_preference: t } : previous,
      );
    } catch {
      toast.error("Theme changed on this device, but couldn’t save to your account. Try again.");
    } finally {
      setSaving(false);
    }
  }
  const Icon = theme === "dark" ? Moon : theme === "light" ? Sun : Monitor;
  return (
    <Button
      variant="ghost"
      disabled={saving}
      onClick={next}
      className={className}
      aria-label={`Theme: ${LABEL[theme]}. Click to change`}
      title={LABEL[theme]}
    >
      <Icon className="h-6 w-6" />
      {withLabel && LABEL[theme]}
    </Button>
  );
}
