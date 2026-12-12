"use client";

import { useUIState } from "@/lib/stateflip/use-ui-state";
import { useStateFlip } from "@/lib/stateflip/store";
import { padText } from "@/lib/stateflip/pad";
import { FEED } from "@/lib/stateflip/data";
import { FlipSurface } from "./flip-surface";
import {
  DemoShell,
  EmptyState,
  ErrorState,
  PartialBanner,
  SkeletonRows,
} from "./demo-states";

export function ActivityFeed() {
  const { status, error } = useUIState("Feed", { data: FEED });
  const { globals, setForced, setGlobals } = useStateFlip();
  const rows = status === "partial" ? FEED.slice(0, 2) : FEED;
  const long = globals.longText;

  return (
    <DemoShell title="Feed" meta="today">

      <FlipSurface state={status}>

        {status === "loading" ? <SkeletonRows rows={4} /> : null}

        {status === "empty" ? (
          <EmptyState

            title="Quiet so far"

            body="When the team ships, reviews, or pages, it lands here."
          />
        ) : null}

        {status === "error" ? (
          <ErrorState
            message={error ?? "Feed request failed"}
            onRetry={() => { setForced("Feed", "natural"); setGlobals({ network: "normal" }); }} />
        ) : null}

        {status === "success" || status === "partial" || status === "natural" ? (
          <div>

            {status === "partial" ? (
              <PartialBanner>
                Latest events loaded. Older history timed out.
              </PartialBanner>
            ) : null}

            <ul className="space-y-2.5">

              {rows.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-3">

                  <p className="text-[0.75em] leading-5">

                    <span className="font-medium">

                      {padText(item.actor, long)}

                    </span>
                    {" "}

                    <span className="text-muted-foreground">
                      {item.action}
                    </span>
                    {" "}

                    <span className="font-mono text-[0.6875em]" translate="no">

                      {padText(item.target, long)}

                    </span>

                  </p>

                  <span className="shrink-0 font-mono text-[0.625em] text-muted-foreground tabular-nums">

                    {item.time}

                  </span>

                </li>
              ))}

            </ul>

          </div>
        ) : null}

      </FlipSurface>

    </DemoShell>
  );
}
