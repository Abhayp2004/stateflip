import type { Metadata } from "next";
import { PlaygroundApp } from "@/components/playground/playground-app";
import { PlaygroundGuide } from "@/components/playground/playground-guide";
import { OG_IMAGE } from "@/lib/og-image";

const DESCRIPTION =
  "Try StateFlip on a live React dashboard. Switch component states and test right-to-left layouts, long text, larger fonts, and slow requests.";

export const metadata: Metadata = {
  title: "Playground: try React UI states live",
  description: DESCRIPTION,
  // Share links append ?uistate=…&rtl=1&scale=150 and friends; without this every
  // shared combination would be crawled as a separate page.
  alternates: { canonical: "/playground" },
  openGraph: {
    title: "StateFlip playground — try it live",
    description: DESCRIPTION,
    url: "https://stateflip.xyz/playground",
    siteName: "StateFlip",
    type: "website",
    images: [OG_IMAGE],
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "StateFlip playground — try it live",
    description: DESCRIPTION,
    images: ["https://stateflip.xyz/opengraph-image"],
  },
};

export default function Page() {
  return <PlaygroundApp><PlaygroundGuide /></PlaygroundApp>;
}
