"use client";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
export type SegmentedOption = { value: string; label: React.ReactNode; disabled?: boolean };
export type SegmentedControlProps = { options: SegmentedOption[]; label: string; value?: string; defaultValue?: string; onValueChange?: (value: string) => void; className?: string };
export function SegmentedControl({ options, label, value, defaultValue, onValueChange, className }: SegmentedControlProps) {
  const [internal, setInternal] = useState(defaultValue ?? options[0]?.value);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const current = value ?? internal;
  function select(index: number) {
    const option = options[index];
    if (!option || option.disabled) return;
    setInternal(option.value);
    onValueChange?.(option.value);
  }
  return <div
    role="radiogroup"
    aria-label={label}
    className={cn("segments", className)}
    style={{ "--segments": options.length } as React.CSSProperties}>

    {options.map((option, index) => <button
      key={option.value}
      ref={node => { refs.current[index] = node; }}
      type="button"
      role="radio"
      aria-checked={current === option.value}
      disabled={option.disabled}
      tabIndex={current === option.value ? 0 : -1}
      onClick={() => select(index)}
      onKeyDown={event => {
        const direction = ["ArrowRight", "ArrowDown"].includes(event.key) ? 1 : ["ArrowLeft", "ArrowUp"].includes(event.key) ? -1 : 0;
        if (!direction && event.key !== "Home" && event.key !== "End") return;
        event.preventDefault();
        let next = event.key === "Home" ? 0 : event.key === "End" ? options.length - 1 : (index + direction + options.length) % options.length;
        for (let attempt = 0; attempt < options.length && options[next].disabled; attempt++) next = (next + (direction || 1) + options.length) % options.length;
        refs.current[next]?.focus(); select(next);
      }}>
      {option.label}
    </button>)}

  </div>;
}
