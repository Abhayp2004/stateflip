import { Heart } from "lucide-react";
import { checkoutUrl, configuredTiers, isTestMode } from "@/lib/dodo";
import "./support.css";

const SITE = "https://stateflip.xyz";

/**
 * Support StateFlip — one-time sponsorship through Dodo Payments.
 *
 * Renders nothing until real product ids are configured, so a half-finished
 * setup can never ship a Sponsor button that leads to a dead checkout.
 */
export function Support() {
  const tiers = configuredTiers();
  if (tiers.length === 0) return null;

  return (
    <section className="support" aria-labelledby="support-title">
      <p className="support-lead" id="support-title">
        <Heart size={15} aria-hidden="true" />
        Support StateFlip
      </p>
      <p className="support-note">
        StateFlip is free and MIT licensed. One-off contributions pay for the
        domain and the time that goes into it.
        {isTestMode && " Test mode — no live payments."}
      </p>
      <div className="support-tiers">
        {tiers.map((tier) => (
          <a
            key={tier.id}
            className="support-tier"
            href={checkoutUrl(tier, SITE)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Sponsor ${tier.amount} — ${tier.label}, ${tier.blurb}`}
          >
            <span className="support-amount">{tier.amount}</span>
            <span className="support-label">{tier.label}</span>
            <span className="support-blurb">{tier.blurb}</span>
          </a>
        ))}
      </div>
    </section>
  );
}
