const SITE = "https://stateflip.xyz";

/**
 * Schema.org JSON-LD for the landing page. Two graphs: the site itself, and the
 * package as a SoftwareApplication, which is what makes a developer tool eligible
 * for rich results. Rendered as a plain script tag rather than next/script so it
 * is present in the static HTML that crawlers read.
 */
const GRAPH = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE}/#website`,
      url: SITE,
      name: "StateFlip",
      description:
        "Flip any React component into loading, empty, error, RTL and other edge-case UI states with one keyboard shortcut.",
      inLanguage: "en-US",
      publisher: { "@id": `${SITE}/#author` },
    },
    {
      "@type": "Person",
      "@id": `${SITE}/#author`,
      name: "Abhay Parekh",
      url: "https://x.com/abhxy03",
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE}/#software`,
      name: "StateFlip",
      description:
        "A React devtool that forces loading, empty, error and partial UI states on any component in your running app, with one keyboard shortcut. Sweep components across RTL, large fonts, mobile widths, long text and dark mode to find edge cases before users do.",
      url: SITE,
      applicationCategory: "DeveloperApplication",
      applicationSubCategory: "React developer tools",
      operatingSystem: "Any",
      author: { "@id": `${SITE}/#author` },
      license: "https://opensource.org/licenses/MIT",
      downloadUrl: "https://www.npmjs.com/package/stateflip",
      installUrl: "https://www.npmjs.com/package/stateflip",
      softwareHelp: `${SITE}/docs`,
      image: `${SITE}/opengraph-image`,
      sameAs: [
        "https://github.com/Abhayp2004/stateflip",
        "https://www.npmjs.com/package/stateflip",
      ],
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      featureList: [
        "Force loading, empty, error and partial states on any component",
        "Right-to-left, long text and font scale page conditions",
        "Network simulation for fetch and XHR, including URL rules",
        "Edge-case matrix sweeping states against conditions",
        "Accessibility checks with axe-core",
        "Shareable links that reproduce an exact UI state",
        "Export scenarios as Playwright, Cypress or Storybook tests",
        "Stripped entirely from production builds",
      ],
    },
  ],
};

export function StructuredData() {
  return (
    <script
      type="application/ld+json"
      // The payload is a module-level literal, never user input.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(GRAPH) }}
    />
  );
}
