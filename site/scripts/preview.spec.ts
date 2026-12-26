import { expect, test } from "@playwright/test";

test("preview controls render each state, recover and reset", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("body")).toHaveAttribute("data-hydrated", "1");
  const demo = page.getByRole("region", { name: "Live demo" });
  const state = (name: string) => demo.getByRole("radio", { name });

  await expect(state("Success")).toBeChecked();
  await state("Loading").click();
  await expect(demo.locator('[aria-busy="true"]')).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(state("Empty")).toBeFocused();
  await expect(demo.getByText("No people yet")).toBeVisible();
  await state("Error").click();
  await demo.getByRole("button", { name: "Retry" }).click();
  await expect(demo.getByRole("listitem")).toHaveCount(4);
  await state("Partial").click();
  await expect(demo.getByRole("listitem")).toHaveCount(2);
  await page.reload();
  await expect(demo.getByRole("listitem")).toHaveCount(2);
  await demo.getByRole("button", { name: "Reset" }).click();
  await expect(state("Success")).toBeChecked();
  await expect(demo.getByRole("listitem")).toHaveCount(4);
  await page.keyboard.press("Control+Shift+u");
  const overlay = page.getByRole("dialog");
  await expect(overlay).toBeVisible();
  await overlay.getByRole("button", { name: "Close overlay" }).press("Escape");
  await expect(overlay).toBeHidden();
});

test("mobile navigation and theme", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  await expect(page.locator("body")).toHaveAttribute("data-hydrated", "1");
  const menu = page.getByRole("button", { name: "Open menu" });
  await menu.click();
  await expect(page.getByRole("navigation", { name: "Mobile" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await page.getByRole("button", { name: "Switch to light mode" }).click();
  await expect(page.getByRole("button", { name: "Switch to dark mode" })).toBeVisible();
  await page.getByRole("link", { name: "Open playground", exact: true }).click();
  await expect(page).toHaveURL(/playground/);
});

test("the preview fits narrow screens and stays still when switching", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("body")).toHaveAttribute("data-hydrated", "1");
  const demo = page.getByRole("region", { name: "Live demo" });
  for (const width of [320, 360, 375, 390, 540, 768, 901, 1024, 1280, 1440]) {
    await page.setViewportSize({ width, height: 812 });
    const overflow = await page.locator(".hero-layout, .hero-copy, .hero-actions, .hero-viewport, .site-header")
      .evaluateAll(elements => elements
        .filter(el => el.scrollWidth > el.clientWidth + 1)
        .map(el => [el.className, el.scrollWidth - el.clientWidth]));
    expect.soft(overflow, `content fits at ${width}px`).toEqual([]);
  }
  const content = {
    Loading: demo.locator('[aria-busy="true"]'),
    Empty: demo.getByText("No people yet"),
    Error: demo.getByText("Couldn’t load this view"),
    Partial: demo.getByText(/2 of 4 people loaded/),
    Success: demo.getByText("Sam Ortega"),
  };
  const startHeight = await demo.evaluate(el => el.clientHeight);
  for (const name of ["Loading", "Empty", "Error", "Partial", "Success"] as const) {
    await demo.getByRole("radio", { name }).click();
    await expect(demo.getByRole("radio", { name })).toBeChecked();
    await expect(content[name]).toBeVisible();
    expect.soft(await demo.evaluate(el => el.clientHeight), name).toBe(startHeight);
  }
});

test("hero effects respond to input and respect reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.locator("body")).toHaveAttribute("data-hydrated", "1");
  const demo = page.getByRole("region", { name: "Live demo" });
  const keys = page.locator(".shortcut-trigger kbd[data-pressed=true]");
  await page.keyboard.down("Control");
  await page.keyboard.down("Shift");
  await expect(keys).toHaveCount(2);
  await page.keyboard.up("Shift");
  await page.keyboard.up("Control");
  await expect(keys).toHaveCount(0);

  const action = page.getByRole("link", { name: "Open playground", exact: true });
  const reflection = () => action.evaluate(el => getComputedStyle(el, "::before").animationName);
  await action.hover();
  expect(await reflection()).toBe("reflect");

  const edge = demo.locator(".frame-light");
  await demo.hover({ position: { x: 10, y: 60 } });
  await expect(edge).toHaveCSS("opacity", "1");
  const lightPosition = () => edge.locator("span").evaluate(el => getComputedStyle(el).transform);
  const start = await lightPosition();
  await demo.hover({ position: { x: 10, y: 200 } });
  await expect.poll(lightPosition).not.toBe(start);

  const switcher = demo.getByRole("radiogroup");
  const aligned = () => switcher.evaluate(el => {
    const indicator = getComputedStyle(el, "::after");
    const selected = el.querySelector('[aria-checked=true]')!.getBoundingClientRect();
    const offset = new DOMMatrix(indicator.transform).m41;
    return Math.abs(el.getBoundingClientRect().left + offset - selected.left) < 1;
  });
  await demo.getByRole("radio", { name: "Partial" }).click();
  await expect.poll(aligned).toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(edge).toBeHidden();
  await action.hover();
  expect(await reflection()).toBe("none");
  await demo.getByRole("radio", { name: "Loading" }).click();
  expect(await switcher.evaluate(el => getComputedStyle(el, "::after").transitionDuration)).toBe("0s");
  expect(await aligned()).toBe(true);
});

test("the state ribbon reverses and respects changes to reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.locator("body")).toHaveAttribute("data-hydrated", "1");
  const gallery = page.locator(".state-gallery");
  const last = gallery.locator(".art-object").last();
  const scrollToGallery = (fraction: number) => gallery.evaluate((el, y) => {
    window.scrollBy({ top: el.getBoundingClientRect().top - innerHeight * y, behavior: "instant" });
  }, fraction);
  await scrollToGallery(.2);
  await expect(last).toHaveCSS("scale", "none");
  await scrollToGallery(.65);
  await expect(last).not.toHaveCSS("scale", "none");
  await expect(gallery.locator(".state-ribbon")).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(gallery.locator(".state-ribbon")).toBeHidden();
  await expect(last).toHaveCSS("scale", "none");
  await expect(gallery.getByRole("button", { pressed: true })).toHaveAccessibleName(/success/i);
});

test("inspector data, share links and state illustrations agree", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("body")).toHaveAttribute("data-hydrated", "1");
  const demo = page.getByRole("region", { name: "Live demo" });
  await demo.getByRole("button", { name: "Inspect data" }).click();
  await demo.getByRole("radio", { name: "Partial" }).click();
  await expect(demo.locator("code")).toContainText("Maya Chen");
  await expect(demo.locator("code")).not.toContainText("Sam Ortega");
  await demo.getByRole("button", { name: "Copy link to this state" }).click();
  await expect(demo.getByText("Link copied")).toBeVisible();
  const link = await page.evaluate(() => navigator.clipboard.readText());
  expect(new URL(link).searchParams.get("uistate")).toBe("UserList:partial");
  await page.getByRole("button", { name: "Try empty in the live demo" }).click();
  await expect(demo.getByRole("radio", { name: "Empty" })).toBeChecked();
  await page.goto(link);
  await expect(demo.getByRole("radio", { name: "Partial" })).toBeChecked();
});

test("search navigates to docs and the selected package manager updates the command", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("body")).toHaveAttribute("data-hydrated", "1");
  await page.keyboard.press("Control+k");
  const search = page.getByRole("combobox", { name: "Search pages and docs" });
  await search.fill("doesnotexist");
  await expect(page.getByText(/No results/)).toBeVisible();
  await search.fill("pnpm");
  await search.press("Enter");
  await expect(page).toHaveURL(/\/docs#install$/);
  await page.getByRole("radio", { name: "pnpm" }).click();
  await expect(page.getByText("pnpm add -D stateflip", { exact: true })).toBeVisible();
});

test("stress test controls stay independent of the hero and retain their settings", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("body")).toHaveAttribute("data-hydrated", "1");
  const tests = page.locator("#features");
  await tests.getByRole("tab", { name: "Network" }).click();
  await tests.getByRole("radio", { name: "Timeout" }).click();
  await expect(tests.getByText("timed out")).toHaveCount(1);
  await tests.getByRole("tab", { name: "Data" }).click();
  await tests.getByRole("radio", { name: "0", exact: true }).click();
  await expect(tests.getByText("No teammates yet")).toBeVisible();
  await tests.getByRole("tab", { name: "Network" }).click();
  await expect(tests.getByRole("radio", { name: "Timeout" })).toBeChecked();
  await expect(page.locator("#live-demo li")).toHaveCount(4);
});

test("the playground inspector targets one component and resets all overrides", async ({ page }) => {
  await page.goto("/playground");
  await expect(page.locator("body")).toHaveAttribute("data-hydrated", "1");
  const controls = page.getByRole("complementary", { name: "Preview controls" });
  await controls.getByRole("radio", { name: "Profile" }).click();
  await controls.getByRole("radio", { name: "Error" }).click();
  const profile = page.locator('[data-stateflip="Profile"]');
  await expect(profile).toHaveAttribute("data-ui-state", "error");
  await expect(page.locator('[data-stateflip="UserList"]')).toHaveAttribute("data-ui-state", "success");
  await controls.getByRole("button", { name: "Reset all" }).click();
  await expect(profile).toHaveAttribute("data-ui-state", "success");
});

test("wheel scrolling over examples and the docs rail can reach the footer", async ({ page }) => {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 740 });
    for (const path of ["/", "/docs"]) {
      await page.goto(path);
      await expect(page.locator("body")).toHaveAttribute("data-hydrated", "1");
      const targets = [".code-content"];
      if (path === "/docs" && width === 1280) targets.push(".docs-sidebar");
      for (const selector of targets) {
        const element = page.locator(selector).first();
        await element.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
        await element.hover();
        const start = await page.evaluate(() => scrollY);
        await page.mouse.wheel(0, 300);
        await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(start + 200);
      }
      await page.mouse.wheel(0, 20000);
      await expect(page.locator(".site-footer")).toBeInViewport({ ratio: .99 });
    }
  }
});

test("demo state changes preserve unrelated URL parameters", async ({ page }) => {
  await page.goto("/?ref=guide#overview");
  await expect(page.locator("body")).toHaveAttribute("data-hydrated", "1");
  await page.getByRole("radio", { name: "Partial" }).click();
  await expect(page).toHaveURL(/uistate=.*partial/);
  expect(new URL(page.url()).searchParams.get("ref")).toBe("guide");
  await page.getByRole("region", { name: "Live demo" }).getByRole("button", { name: "Reset" }).click();
  await expect(page).toHaveURL(/\?ref=guide#overview$/);
});

test("the floating overlay scrolls to its footer and replays saved scenarios", async ({ page }) => {
  await page.goto("/playground");
  await expect(page.locator("body")).toHaveAttribute("data-hydrated", "1");
  await page.keyboard.press("Control+Shift+u");
  const panel = page.getByRole("dialog", { name: "StateFlip" });
  const body = panel.locator(".overlay-scroll");
  const close = panel.getByRole("button", { name: "Close overlay" });
  const copy = panel.getByRole("button", { name: "Copy Share Link" });
  await expect(panel).toBeVisible();
  for (const [width, height] of [[1280, 620], [320, 568], [740, 360], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await expect(panel).toBeInViewport({ ratio: .999 });
    await expect.poll(() => body.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
    await body.hover();
    await page.mouse.wheel(0, 1600);
    await expect(copy).toBeInViewport({ ratio: .99 });
    await expect(close).toBeInViewport({ ratio: .99 });
    await page.mouse.wheel(0, -1600);
    await expect(panel.getByRole("textbox", { name: "Search components" })).toBeInViewport({ ratio: .99 });
  }
  const rtl = panel.getByRole("switch", { name: "Right to left" });
  await rtl.click();
  await panel.locator("summary").click();
  await panel.getByLabel("Scenario name").fill("Arabic layout");
  await panel.getByRole("button", { name: "Save current" }).click();
  await panel.getByRole("button", { name: "Reset forced states" }).click();
  await expect(rtl).not.toBeChecked();
  await close.click();
  await page.keyboard.press("Control+Shift+u");
  await panel.locator("summary").click();
  await panel.getByRole("button", { name: "Replay Arabic layout" }).click();
  await expect(rtl).toBeChecked();
  await panel.getByRole("button", { name: "Delete Arabic layout" }).click();
  await expect(panel.locator("summary")).toContainText("(0)");
});

test("homepage overlay fits a short window and links to workflow docs", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 580 });
  await page.goto("/");
  await expect(page.locator("body")).toHaveAttribute("data-hydrated", "1");
  await page.keyboard.press("Control+Shift+u");
  const dialog = page.getByRole("dialog", { name: "StateFlip" });
  await expect(dialog).toBeInViewport({ ratio: .999 });
  await dialog.locator(".overlay-scroll").hover();
  await page.mouse.wheel(0, 1600);
  await expect(dialog.getByRole("button", { name: "Copy Share Link" })).toBeInViewport({ ratio: .99 });
  await dialog.getByRole("link", { name: /Accessibility/ }).click();
  await expect(page.locator("h2#workflows")).toBeInViewport();
});

test("footer reveals the landscape without moving links or trapping the scroll", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.locator("body")).toHaveAttribute("data-hydrated", "1");
  const footer = page.locator(".site-footer");
  const scene = footer.locator(".footer-landscape");
  const ridge = scene.locator(".footer-ridge");
  const artwork = () => ridge.evaluate(el => getComputedStyle(el).backgroundImage);
  const offset = () => ridge.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).m42);
  const halfway = () => scene.evaluate(el =>
    window.scrollBy({ top: el.getBoundingClientRect().top - innerHeight + el.clientHeight / 2, behavior: "instant" }));
  await halfway();
  await expect.poll(offset).toBeLessThan(-10);
  await expect.poll(artwork).toContain("traverse-night");
  await page.keyboard.press("End");
  await expect(footer).toBeInViewport({ ratio: .99 });
  await expect.poll(offset).toBeGreaterThan(-1);
  await expect(page.locator(".overlay-pill")).toBeHidden();
  const glint = scene.locator(".trail path").first();
  const wing = scene.locator(".wing").first();
  await expect(glint).toHaveCSS("animation-name", "trail-light");
  await expect(glint).toHaveCSS("animation-iteration-count", "1");
  await expect(wing).toHaveCSS("animation-name", "wingbeat");
  await page.getByRole("button", { name: "Switch to light mode" }).click();
  await expect.poll(artwork).toContain("traverse-day");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(glint).toHaveCSS("animation-name", "none");
  await expect(wing).toHaveCSS("animation-name", "none");
  await halfway();
  await expect(ridge).toHaveCSS("animation-name", "none");
  await expect(scene.locator(".footer-flock")).toHaveCSS("animation-name", "none");
  await footer.getByRole("link", { name: "Back to top" }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await page.setViewportSize({ width: 320, height: 650 });
  await page.keyboard.press("End");
  await expect(footer).toBeInViewport({ ratio: .99 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await footer.getByRole("link", { name: "Workflows" }).click();
  await expect(page.locator("#workflows")).toBeInViewport();
});
