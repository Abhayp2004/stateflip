import { StateFlipProvider } from "@/lib/stateflip/store";
import type { Metadata } from "next";
import { DocsPage } from "@/components/docs/docs-page";
import { OverlayPanel } from "@/components/stateflip/overlay-panel";

export const metadata: Metadata = {
  title: "Docs",
  description:
    "Install StateFlip, wrap the tree, force UI states, share a link, and keep it out of production.",
};

export default function Page() {
  return (
    <StateFlipProvider persist="url">

      <DocsPage />

      <OverlayPanel placement="floating" />

    </StateFlipProvider>
  );
}
