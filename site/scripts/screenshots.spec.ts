import { test } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const OUT = process.env.SHOT_DIR ?? path.resolve("screenshots");

test("capture pages", async ({ browser }) => {
  fs.mkdirSync(OUT, { recursive: true });
  const artifacts = process.env.ARTIFACT_DIR;
  if (artifacts) fs.mkdirSync(artifacts, { recursive: true });

  const shots: { name: string; url: string; width: number; height: number; theme: "dark" | "light" }[] = [
    { name: "landing-desktop-dark", url: "/", width: 1440, height: 900, theme: "dark" },
    { name: "landing-laptop-dark", url: "/", width: 1280, height: 800, theme: "dark" },
    { name: "landing-tablet-dark", url: "/", width: 768, height: 1024, theme: "dark" },
    { name: "landing-small-dark", url: "/", width: 375, height: 900, theme: "dark" },
    { name: "landing-mobile-dark", url: "/", width: 390, height: 844, theme: "dark" },
    { name: "landing-desktop-light", url: "/", width: 1440, height: 900, theme: "light" },
    { name: "docs-desktop-dark", url: "/docs", width: 1440, height: 900, theme: "dark" },
    { name: "docs-mobile-dark", url: "/docs", width: 390, height: 844, theme: "dark" },
    { name: "playground-desktop-dark", url: "/playground", width: 1440, height: 900, theme: "dark" },
    { name: "playground-mobile-dark", url: "/playground", width: 390, height: 844, theme: "dark" },
  ];

  for (const shot of shots) {
    const context = await browser.newContext({
      viewport: { width: shot.width, height: shot.height },
      colorScheme: shot.theme,
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    await page.addInitScript((theme) => {
      document.documentElement.classList.toggle("dark", theme === "dark");
      document.documentElement.classList.toggle("light", theme === "light");
      localStorage.setItem("theme", theme);
    }, shot.theme);
    await page.goto(shot.url, { waitUntil: "load" });
    await page.waitForFunction(() => document.body.dataset.hydrated === "1", undefined, {
      timeout: 15000,
    });
    await page.evaluate((theme) => {
      localStorage.setItem("theme", theme);
      document.documentElement.classList.toggle("dark", theme === "dark");
    }, shot.theme);
    await page.addStyleTag({ content: "nextjs-portal { display: none }" });
    await page.evaluate(() => document.fonts.ready);
    const dest = path.join(OUT, `${shot.name}.png`);
    await page.screenshot({ path: dest, fullPage: false });
    if (artifacts) await page.screenshot({
      path: path.join(artifacts, `${shot.name}.png`),
      fullPage: false,
    });
    await context.close();
  }
});
