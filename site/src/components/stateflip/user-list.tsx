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

function Avatar({ initials }: { initials: string }) {
  return <span aria-hidden className="demo-avatar">
    {initials}
  </span>;
}

export function UserList({
  title = "UserList",
}: {
  title?: string;
}) {
  const { status, error } = useUIState("UserList", { data: USERS });
  const { globals, setForced, setGlobals } = useStateFlip();
  const rows =
    status === "partial" ? USERS.slice(0, 2) : USERS;
  const long = globals.longText;

  return (
    <DemoShell title={title} meta={`${rows.length} / ${USERS.length}`}>

      <FlipSurface state={status}>

        {status === "loading" ? <SkeletonRows rows={4} /> : null}

        {status === "empty" ? (
          <EmptyState

            title="No people yet"

            body="Invite a teammate and they show up here. This list is ready when you are."
          />
        ) : null}

        {status === "error" ? (
          <ErrorState
            message={error ?? "Request failed"}
            onRetry={() => { setForced("UserList", "natural"); setGlobals({ network: "normal" }); }} />
        ) : null}

        {status === "success" || status === "partial" || status === "natural" ? (
          <div>

            {status === "partial" ? (
              <PartialBanner>
                2 of 4 people loaded. The rest of the request never returned.
              </PartialBanner>
            ) : null}

            <ul className="divide-y divide-border">

              {rows.map((user) => (
                <li key={user.id} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">

                  <Avatar initials={user.initials} />

                  <div className="min-w-0">

                    <p className="demo-name truncate font-medium">

                      {padText(user.name, long)}

                    </p>

                    <p className="demo-detail truncate text-muted-foreground">

                      {padText(`${user.role} · ${user.city}`, long)}

                    </p>

                  </div>

                </li>
              ))}

            </ul>

          </div>
        ) : null}

      </FlipSurface>

    </DemoShell>
  );
}
