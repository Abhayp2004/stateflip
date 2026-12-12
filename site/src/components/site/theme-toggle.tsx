"use client";
import { useEffect, useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
function subscribe() { return () => { }; }
export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const dark = !mounted || theme !== "light";
  useEffect(() => {
    document.querySelectorAll('meta[name="theme-color"]').forEach(meta => { meta.setAttribute("content", dark ? "#0A0A09" : "#F3F0E9"); meta.removeAttribute("media"); });
  }, [dark]);
  return <button
    type="button"
    onClick={() => setTheme(dark ? "light" : "dark")}
    className="icon-button theme-toggle"
    aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}>
    <span key={String(dark)}>
      {dark ? <Sun size={17} strokeWidth={1.5} /> : <Moon size={17} strokeWidth={1.5} />}
    </span>
  </button>;
}
