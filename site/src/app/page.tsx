import { StateFlipProvider } from "@/lib/stateflip/store";
import { StructuredData } from "@/components/site/structured-data";
import { Hero } from "@/components/landing/hero";
import { Stats } from "@/components/landing/stats";
import { CodeSection } from "@/components/landing/code-section";
import { Features } from "@/components/landing/features";
import { Closing } from "@/components/landing/closing";
import { OverlayPanel } from "@/components/stateflip/overlay-panel";
import { StateMap } from "@/components/landing/state-map";
import { FAQ } from "@/components/landing/faq";
export default function HomePage() {
  return <StateFlipProvider persist="url">
    <StructuredData />
    <main id="content" className="landing">
      <Hero />
      <Stats />
      <StateMap />
      <CodeSection />
      <Features />
      <FAQ />
      <Closing />
      <OverlayPanel launcherAfterId="overview" />
    </main>
  </StateFlipProvider>;
}
