import { StateFlipProvider } from "@/lib/stateflip/store";
import type { Metadata } from "next";
import { DocsPage } from "@/components/docs/docs-page";
import { OG_IMAGE } from "@/lib/og-image";
import { OverlayPanel } from "@/components/stateflip/overlay-panel";

const DESCRIPTION =
  "Install StateFlip, wrap the tree, force UI states, share a link, and keep it out of production.";

export const metadata: Metadata = {
  title: "Docs: React UI state testing quickstart",
  description: DESCRIPTION,
  alternates: { canonical: "/docs" },
  openGraph: {
    title: "StateFlip docs — quickstart and API",
    description: DESCRIPTION,
    url: "https://stateflip.xyz/docs",
    siteName: "StateFlip",
    type: "article",
    images: [OG_IMAGE],
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "StateFlip docs — quickstart and API",
    description: DESCRIPTION,
    images: ["https://stateflip.xyz/opengraph-image"],
  },
};

export default function Page() {
  return (
    <StateFlipProvider persist="url">

      <DocsPage />

      <OverlayPanel placement="floating" />

    </StateFlipProvider>
  );
}
