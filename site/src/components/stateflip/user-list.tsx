"use client";

import { MapPin } from "lucide-react";
import { useUIState } from "@/lib/stateflip/use-ui-state";
import { useStateFlip } from "@/lib/stateflip/store";
import { padText } from "@/lib/stateflip/pad";
import type { UIState } from "@/lib/stateflip/types";
import { USERS } from "@/lib/stateflip/data";
import { FlipSurface } from "./flip-surface";
import { UserAvatar } from "./user-avatar";
import { DemoShell, EmptyState, ErrorState, PartialBanner, SkeletonRows } from "./demo-states";

export function visibleUsers(status: UIState) {
  if (status === "success") return USERS;
  if (status === "partial") return USERS.slice(0, 2);
  return [];
}

export function UserList({ title = "UserList", heading }: { title?: string; heading?: "h2" | "h3" }) {
  const { status, error } = useUIState("UserList", { data: USERS });
  const { globals, setForced, setGlobals, pageForced } = useStateFlip();
  const rows = visibleUsers(status);
  const meta = status === "loading" ? "…" : status === "error" ? "—" : String(rows.length);

  return (
    <DemoShell title={title} meta={meta} className="user-list" heading={heading}>
      <FlipSurface state={status}>
        {status === "loading" && <SkeletonRows rows={4} />}
        {status === "empty" && (
          <EmptyState title="No people yet" body="Invite a teammate and they’ll show up here." />
        )}
        {status === "error" && (
          <ErrorState message={error ?? "Request failed"} onRetry={() => {
            if (globals.network === "fail") setGlobals({ network: "normal" });
            setForced("UserList", pageForced === "error" ? "success" : "natural");
          }} />
        )}
        {rows.length > 0 && (
          <>
            {status === "partial" && (
              <PartialBanner>2 of 4 people loaded. The rest of the request never returned.</PartialBanner>
            )}
            <ul className="divide-y divide-border">
              {rows.map(user => (
                <li key={user.id} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
                  <UserAvatar id={user.id} initials={user.initials} />
                  <div className="min-w-0">
                    <p className="demo-name truncate font-medium">{padText(user.name, globals.longText)}</p>
                    <p className="demo-detail truncate text-muted-foreground">
                      {padText(user.role, globals.longText)}<span className="inline-city"> · {user.city}</span>
                    </p>
                  </div>
                  <span className="user-city"><MapPin size={13} aria-hidden="true" />{user.city}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </FlipSurface>
    </DemoShell>
  );
}
