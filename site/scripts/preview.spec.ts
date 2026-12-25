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
