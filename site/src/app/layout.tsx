import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import "./globals.css";
import { Providers } from "@/components/site/providers";
import { Nav } from "@/components/site/nav";
import { Footer } from "@/components/site/footer";

// Reuse the variable Geist files bundled with the installed Next.js version.
// next/font still optimizes/preloads them, without a build-time Google request.
const geistSans = localFont({
  src: "../../node_modules/next/dist/next-devtools/server/font/geist-latin.woff2",
  variable: "--font-geist-sans",
  weight: "100 900",
  display: "swap",
});

const geistMono = localFont({
  src: "../../node_modules/next/dist/next-devtools/server/font/geist-mono-latin.woff2",
  variable: "--font-geist-mono",
  weight: "100 900",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "StateFlip — Every UI state. One shortcut.",
    template: "%s · StateFlip",
  },
  description:
    "Drop-in React overlay. Press Ctrl+Shift+U and force loading, empty, error, success, or partial data on any component. Share the URL. Stripped from production.",
  authors: [{ name: "Abhay Parekh" }],
  keywords: [
    "React",
    "developer tools",
    "UI states",
    "loading",
    "empty",
    "error",
    "StateFlip",
  ],
  metadataBase: new URL("https://stateflip.xyz"),
  openGraph: {
    title: "StateFlip — Every UI state. One shortcut.",
    description:
      "Force UI states in the live React tree. One shortcut. Zero production cost.",
    url: "https://stateflip.xyz",
    siteName: "StateFlip",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0A0A09" },
    { media: "(prefers-color-scheme: light)", color: "#F3F0E9" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html

      lang="en"

      suppressHydrationWarning

      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >

      <head>
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5879947764034091"
          crossOrigin="anonymous"
        />
      </head>
      <body id="top" className="min-h-full flex flex-col">

        <Script id="theme-boot" strategy="beforeInteractive">

          {`(function(){try{var t=localStorage.getItem("theme");if(t==="light")document.documentElement.classList.remove("dark");else document.documentElement.classList.add("dark");}catch(e){document.documentElement.classList.add("dark");}})();`}

        </Script>

        <Providers>

          <div className="page-grid" aria-hidden="true">
            {Array.from({ length: 13 }, (_, i) => <span key={i} />)}
          </div>

          <Nav />

          <div className="flex flex-1 flex-col">
            {children}
          </div>

          <Footer />

        </Providers>

      </body>

    </html>
  );
}
