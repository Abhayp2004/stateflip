"use client";

import { useUIState } from "@/lib/stateflip/use-ui-state";
import { useStateFlip } from "@/lib/stateflip/store";
import { padText } from "@/lib/stateflip/pad";
import { USERS } from "@/lib/stateflip/data";
import { FlipSurface } from "./flip-surface";
import {
  DemoShell,
  EmptyState,
  ErrorState,
  PartialBanner,
  SkeletonRows,
} from "./demo-states";

const user = USERS[0];

export function ProfileCard() {
  const { status, error } = useUIState("Profile", { data: user });
  const { globals, setForced, setGlobals } = useStateFlip();
  const long = globals.longText;

  return (
    <DemoShell title="Profile" meta={user.city}>

      <FlipSurface state={status}>

        {status === "loading" ? <SkeletonRows rows={3} /> : null}

        {status === "empty" ? (
          <EmptyState

            title="No profile selected"

            body="Pick someone from the list. This card stays empty until you do."
          />
        ) : null}

        {status === "error" ? (
          <ErrorState
            message={error ?? "Profile request failed"}
            onRetry={() => { setForced("Profile", "natural"); setGlobals({ network: "normal" }); }} />
        ) : null}

        {status === "success" || status === "partial" || status === "natural" ? (
          <div>

            {status === "partial" ? (
              <PartialBanner>
                Name loaded. Role and location are still pending.
              </PartialBanner>
            ) : null}

            <p className="text-[1.125em] font-medium tracking-tight">

              {padText(user.name, long)}

            </p>

            {status !== "partial" ? (
              <>
                <p className="mt-1 text-[0.8125em] text-muted-foreground">

                  {padText(user.role, long)}

                </p>
                <p className="mt-3 font-mono text-[0.6875em] text-muted-foreground">

                  {padText(`Based in ${user.city}`, long)}

                </p>
              </>
            ) : (
              <p className="mt-2 text-[0.8125em] text-muted-foreground">—</p>
            )}

            <div className="mt-4 flex gap-2">

              <span className="rounded-md bg-muted px-2 py-1 font-mono text-[0.625em]">
                admin
              </span>

              <span className="rounded-md bg-muted px-2 py-1 font-mono text-[0.625em]">
                billing
              </span>

            </div>

          </div>
        ) : null}

      </FlipSurface>

    </DemoShell>
  );
}
