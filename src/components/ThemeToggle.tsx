import { Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type Theme = "system" | "light" | "dark";
const ORDER: Theme[] = ["dark", "light", "system"];
const LABEL: Record<Theme, string> = { dark: "Dark mode", light: "Light mode", system: "System theme" };
const EVENT = "atgram-theme-change";

export function applyTheme(t: Theme) {
  const dark = t === "dark" || (t === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  localStorage.setItem("atgram-theme", t);
  window.dispatchEvent(new CustomEvent(EVENT, { detail: t }));
}

/** Saves the theme to this device and the signed-in account. */
export async function saveTheme(t: Theme) {
  applyTheme(t);
  const { data } = await supabase.auth.getSession();
  const uid = data.session?.user.id;
  if (uid) await supabase.from("profiles").update({ theme_preference: t }).eq("id", uid);
}

/** Applies the account's saved theme when the profile loads on any device. */
export function useSyncedTheme(pref: string | undefined) {
  useEffect(() => {
    if (pref === "dark" || pref === "light" || pref === "system") {
      if (localStorage.getItem("atgram-theme") !== pref) applyTheme(pref);
    }
  }, [pref]);
}

export function ThemeToggle({ className, withLabel }: { className?: string; withLabel?: boolean }) {
  const [theme, setTheme] = useState<Theme>("dark");
  const qc = useQueryClient();
  useEffect(() => {
    setTheme((localStorage.getItem("atgram-theme") as Theme) || "dark");
    const on = (e: Event) => setTheme((e as CustomEvent<Theme>).detail);
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  async function next() {
    const t: Theme = ORDER[(ORDER.indexOf(theme) + 1) % ORDER.length] ?? "dark";
    await saveTheme(t);
    qc.invalidateQueries({ queryKey: ["me"] });
  }
  const Icon = theme === "dark" ? Moon : theme === "light" ? Sun : Monitor;
  return (
    <button onClick={next} className={className} aria-label={`Theme: ${LABEL[theme]}. Click to change`} title={LABEL[theme]}>
      <Icon className="h-6 w-6" />
      {withLabel && LABEL[theme]}
    </button>
  );
}
