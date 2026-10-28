import { Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

type Theme = "system" | "light" | "dark";
const ORDER: Theme[] = ["dark", "light", "system"];
const LABEL: Record<Theme, string> = { dark: "Dark mode", light: "Light mode", system: "System theme" };

function apply(t: Theme) {
  const dark = t === "dark" || (t === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
}

export function ThemeToggle({ className, withLabel }: { className?: string; withLabel?: boolean }) {
  const [theme, setTheme] = useState<Theme>("dark");
  useEffect(() => {
    setTheme((localStorage.getItem("atgram-theme") as Theme) || "dark");
  }, []);
  function next() {
    const t: Theme = ORDER[(ORDER.indexOf(theme) + 1) % ORDER.length] ?? "dark";
    setTheme(t);
    localStorage.setItem("atgram-theme", t);
    apply(t);
  }
  const Icon = theme === "dark" ? Moon : theme === "light" ? Sun : Monitor;
  return (
    <button onClick={next} className={className} aria-label={`Theme: ${LABEL[theme]}. Click to change`} title={LABEL[theme]}>
      <Icon className="h-6 w-6" />
      {withLabel && LABEL[theme]}
    </button>
  );
}
