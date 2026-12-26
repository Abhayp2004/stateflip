"use client";

import { Check, Link2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useStateFlip } from "@/lib/stateflip/store";
import { shareUrl } from "@/lib/stateflip/share";
import type { ForcedState } from "@/lib/stateflip/types";

export function CopyStateLink({ state }: { state: ForcedState }) {
  const { snapshot } = useStateFlip();
  const [feedback, setFeedback] = useState("");
  const timer = useRef<number>(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    const current = snapshot();
    current.forced = { ...current.forced, UserList: state };
    const url = new URL(shareUrl(current));
    url.hash = "overview";
    try {
      await navigator.clipboard.writeText(url.href);
      setFeedback("Link copied");
    } catch {
      window.prompt("Copy this link", url.href);
    }
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setFeedback(""), 2000);
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" onClick={copy} aria-label="Copy link to this state">
          {feedback ? <Check size={16} aria-hidden="true" /> : <Link2 size={17} aria-hidden="true" />}
          <span role="status" className="copy-state-status">{feedback}</span>
        </button>
      </TooltipTrigger>
      <TooltipContent sideOffset={4}>{feedback || "Copy link to this state"}</TooltipContent>
    </Tooltip>
  );
}
