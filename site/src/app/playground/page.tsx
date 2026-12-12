import type { Metadata } from "next";
import { PlaygroundApp } from "@/components/playground/playground-app";

export const metadata: Metadata = {
  title: "Playground",
  description:
    "A fake ops dashboard with a working StateFlip overlay. Flip UserList, Profile, and Feed. Toggle RTL, long text, type scale, and fetch.",
};

export default function Page() {
  return <PlaygroundApp />;
}
