import "@/styles/neat-annotations.css";
import { StateFlipProvider } from "@/lib/stateflip/store";
import { Hero } from "@/components/landing/hero";
import { Stats } from "@/components/landing/stats";
import { CodeSection } from "@/components/landing/code-section";
import { StatesGallery } from "@/components/landing/states-gallery";
import { Features } from "@/components/landing/features";
import { DeeperTesting } from "@/components/landing/deeper-testing";
import { Closing } from "@/components/landing/closing";
import { OverlayPanel } from "@/components/stateflip/overlay-panel";
import { StateMap } from "@/components/landing/state-map";
import { Workflow } from "@/components/landing/workflow";
import { FAQ } from "@/components/landing/faq";
export default function HomePage() {
  return <StateFlipProvider persist="url">
    <main id="content">
      <Hero />
      <Stats />
      <StateMap />
      <CodeSection />
      <StatesGallery />
      <Features />
      <DeeperTesting />
      <Workflow />
      <FAQ />
      <Closing />
      <OverlayPanel launcherAfterId="overview" />
    </main>
  </StateFlipProvider>;
}
