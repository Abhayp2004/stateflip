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
    {/* The dark hero art is the largest paint and CSS alone reveals it late.
        Media queries match the breakpoint in hero.css. */}
    <link rel="preload" as="image" type="image/webp" fetchPriority="high"
      href="/backgrounds/night-traces.webp" media="(min-width: 900.02px)" />
    <link rel="preload" as="image" type="image/webp" fetchPriority="high"
      href="/backgrounds/night-traces-small.webp" media="(max-width: 900px)" />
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
