/**
 * Dodo Payments static checkout links.
 *
 * The site is statically exported (`output: "export"`) and served as files by
 * Cloudflare Workers, so there is no server to create a checkout session on.
 * Dodo's documented path for that case is a static payment link straight to a
 * product — no API call, and no secret key in the bundle.
 *
 * Nothing is unlocked by paying here, so there is no webhook to verify and no
 * access to grant. That is the only reason a link-only integration is correct:
 * for anything gated, the grant has to come from a verified webhook.
 *
 * To go live:
 *   1. Create three one-time products in the Dodo dashboard.
 *   2. Put their `pdt_…` ids in NEXT_PUBLIC_DODO_TIER_{SMALL,MID,LARGE}.
 *   3. Leave NEXT_PUBLIC_DODO_TEST unset. Test-mode products are separate
 *      objects with different ids — they do not carry over to live.
 */

export interface SponsorTier {
  id: string;
  label: string;
  amount: string;
  blurb: string;
  productId: string | undefined;
}

// Env vars are inlined at build time by Next, which is what we want for a
// static export: no runtime lookup, nothing to configure on the host.
const TEST_MODE = process.env.NEXT_PUBLIC_DODO_TEST === "1";

const BASE = TEST_MODE
  ? "https://test.checkout.dodopayments.com/buy"
  : "https://checkout.dodopayments.com/buy";

export const SPONSOR_TIERS: SponsorTier[] = [
  {
    id: "small",
    label: "Coffee",
    amount: "$5",
    blurb: "One-off thanks",
    productId: process.env.NEXT_PUBLIC_DODO_TIER_SMALL,
  },
  {
    id: "mid",
    label: "Supporter",
    amount: "$25",
    blurb: "Keeps the lights on",
    productId: process.env.NEXT_PUBLIC_DODO_TIER_MID,
  },
  {
    id: "large",
    label: "Sponsor",
    amount: "$100",
    blurb: "Funds a release",
    productId: process.env.NEXT_PUBLIC_DODO_TIER_LARGE,
  },
];

/** A Dodo product id, rather than a placeholder or an empty env var. */
function isRealProduct(id: string | undefined): id is string {
  return typeof id === "string" && /^pdt_[A-Za-z0-9]+$/.test(id);
}

/** Tiers that are actually buyable. Empty until the ids are configured. */
export const configuredTiers = (): SponsorTier[] =>
  SPONSOR_TIERS.filter((tier) => isRealProduct(tier.productId));

/**
 * Static checkout URL for a tier. `redirect_url` only returns the buyer to the
 * site afterwards — Dodo is explicit that it is a UI hint and never proof of
 * payment, which is fine here because nothing is gated behind it.
 */
export function checkoutUrl(tier: SponsorTier, origin?: string): string {
  const url = new URL(`${BASE}/${tier.productId}`);
  url.searchParams.set("quantity", "1");
  if (origin) url.searchParams.set("redirect_url", `${origin}/?sponsored=1`);
  return url.toString();
}

export const isTestMode = TEST_MODE;
