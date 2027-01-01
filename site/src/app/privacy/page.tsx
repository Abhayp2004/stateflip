import type { Metadata } from "next";
import { OG_IMAGE } from "@/lib/og-image";

const TITLE = "StateFlip privacy policy";
const DESCRIPTION =
  "How stateflip.xyz handles site delivery, browser storage for demo settings, and advertising cookies.";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: DESCRIPTION,
  alternates: { canonical: "/privacy" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: "https://stateflip.xyz/privacy",
    siteName: "StateFlip",
    type: "website",
    images: [OG_IMAGE],
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: [OG_IMAGE.url],
  },
};

export default function PrivacyPage() {
  return (
    <main className="container py-32" style={{ maxWidth: "68ch" }}>
      <article className="space-y-5 leading-7 [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold">
        <h1 className="text-4xl font-semibold tracking-tight">Privacy policy</h1>
        <p>This policy covers stateflip.xyz, including the documentation and interactive playground.</p>
        <h2>Site delivery and demo settings</h2>
        <p>Cloudflare hosts this site and processes request details such as your IP address, browser information and the requested URL to deliver and protect the site.</p>
        <p>StateFlip uses browser storage to remember preferences such as your theme, panel position and saved demo scenarios. Clear site data in your browser to remove them. Shared demo URLs can contain state selections. Keep private information out of those links.</p>
        <h2>Advertising and cookies</h2>
        <p>This site loads Google AdSense. Google and other advertising partners may use cookies, web beacons, IP addresses and device identifiers to deliver and measure ads. Google and its partners may use advertising cookies to personalize ads based on visits to this and other websites.</p>
        <p>Learn <a href="https://policies.google.com/technologies/partner-sites">how Google uses data from partner sites</a>. You can opt out of personalized Google ads in <a href="https://myadcenter.google.com/">My Ad Center</a>, manage other participating vendors through <a href="https://optout.aboutads.info/">AdChoices</a>, or restrict cookies in your browser.</p>
        <h2>Questions</h2>
        <p>Contact <a href="https://x.com/abhxy03">Abhay Parekh</a> about this site’s privacy practices. Please avoid posting personal details publicly.</p>
      </article>
    </main>
  );
}
