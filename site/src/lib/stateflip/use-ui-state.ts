"use client";

import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { useStateFlip } from "./store";
import type { UIState } from "./types";

type Natural = {
  loading?: boolean;
  error?: Error | string | null;
  data?: unknown;
};

export type ResolvedUI = {
  status: UIState;
  loading: boolean;
  error: string | null;
  empty: boolean;
  partial: boolean;
  forced: boolean;
};

export function useUIState(id: string, natural: Natural = {}): ResolvedUI {
  const flip = useStateFlip();
  const { register, unregister } = flip;

  useLayoutEffect(() => {
    register({ id, label: id });
    return () => unregister(id);
  }, [id, register, unregister]);

  const resolved = flip.resolve(id);
  const network = flip.globals.network;
  const slowKey = `${network}:${resolved}`;
  const [slowReleased, setSlowReleased] = useState<string | null>(null);

  useEffect(() => {
    if (network !== "slow") return;
    const current = slowKey;
    const timer = window.setTimeout(() => setSlowReleased(current), 1800);
    return () => window.clearTimeout(timer);
  }, [network, slowKey]);

  const slowHold = network === "slow" && slowReleased !== slowKey;

  return useMemo(() => {
    let status: UIState = resolved;
    if (status === "natural") {
      if (network === "fail") status = "error";
      else if (network === "slow" && slowHold) status = "loading";
      else if (natural.loading) status = "loading";
      else if (natural.error) status = "error";
      else if (
        Array.isArray(natural.data) &&
        natural.data.length === 0
      ) {
        status = "empty";
      } else {
        status = "success";
      }
    }

    return {
      status,
      loading: status === "loading",
      error:
        status === "error"
          ? typeof natural.error === "string"
            ? natural.error
            : natural.error?.message ?? "Forced by StateFlip"
          : null,
      empty: status === "empty",
      partial: status === "partial",
      forced: resolved !== "natural" || flip.pageForced !== "natural",
    };
  }, [resolved, network, slowHold, natural.loading, natural.error, natural.data, flip.pageForced]);
}
