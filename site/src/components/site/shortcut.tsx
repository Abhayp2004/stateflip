"use client";

import { useEffect, useState } from "react";

// Aceternity's Keyboard interaction, limited to the StateFlip shortcut.
export function Shortcut({ interactive = false }: { interactive?: boolean }) {
  const [pressed, setPressed] = useState({ ctrl: false, shift: false, u: false });

  useEffect(() => {
    if (!interactive) return;

    function sync(event: KeyboardEvent) {
      if (event.repeat) return;
      const key = event.key.toLowerCase();
      if (!["control", "meta", "shift", "u"].includes(key)) return;
      setPressed({
        ctrl: event.ctrlKey || event.metaKey,
        shift: event.shiftKey,
        u: key === "u" && event.type === "keydown",
      });
    }

    function release() {
      setPressed({ ctrl: false, shift: false, u: false });
    }

    window.addEventListener("keydown", sync);
    window.addEventListener("keyup", sync);
    window.addEventListener("blur", release);
    return () => {
      window.removeEventListener("keydown", sync);
      window.removeEventListener("keyup", sync);
      window.removeEventListener("blur", release);
    };
  }, [interactive]);

  return (
    <span className="shortcut" aria-label="Control plus Shift plus U">
      <kbd data-pressed={pressed.ctrl}>Ctrl</kbd>
      <span aria-hidden="true">+</span>
      <kbd data-pressed={pressed.shift}>Shift</kbd>
      <span aria-hidden="true">+</span>
      <kbd data-pressed={pressed.u}>U</kbd>
    </span>
  );
}
