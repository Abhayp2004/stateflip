import type { Metadata } from "next";
import { PlaygroundApp } from "@/components/playground/playground-app";

export const metadata: Metadata = {
  title: "Playground",
  description:
    "Try StateFlip on a live React dashboard. Switch component states and test right-to-left layouts, long text, larger fonts, and slow requests.",
};

export default function Page() {
  return <PlaygroundApp />;
}
