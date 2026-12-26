import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const css = readFileSync(new URL("../src/app/globals.css", import.meta.url), "utf8");
function tokens(selector, source = css) {
  const block = source.slice(source.indexOf(`${selector} {`)).split("}")[0];
  return Object.fromEntries([...block.matchAll(/--([\w-]+):\s*(#[\da-f]{6})/gi)].map(([, name, value]) => [name, value]));
}
// The gallery now uses the common surface color in each theme.
// Check the tinted hover state in addition to the base surfaces.
function studyHover(palette) {
  const channels = [1, 3, 5].map(i => {
    const base = parseInt(palette.surface.slice(i, i + 2), 16);
    const signal = parseInt(palette.signal.slice(i, i + 2), 16);
    return Math.round(base * .96 + signal * .04).toString(16).padStart(2, "0");
  });
  return "#" + channels.join("");
}
function luminance(hex) {
  const values = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
  return values[0] * .2126 + values[1] * .7152 + values[2] * .0722;
}
function contrast(a, b) {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + .05) / (low + .05);
}
for (const [theme, selector] of [["light", ":root"], ["dark", ".dark"]]) {
  const palette = tokens(selector);
  let minimum = Infinity;
  for (const fg of ["fg", "fg-muted", "fg-subtle", "signal-ink", "error", "success", "partial"]) {
    for (const bg of ["bg", "surface", "surface-2"]) {
      const ratio = contrast(palette[fg], palette[bg]);
      assert(ratio >= 4.5, `${theme}: ${fg}/${bg} only ${ratio.toFixed(2)}:1`);
      minimum = Math.min(minimum, ratio);
    }
  }
  const hover = studyHover(palette);
  for (const fg of ["fg", "fg-muted", "signal-ink"]) {
    assert(contrast(palette[fg], hover) >= 4.5, `${theme}: ${fg} on hovered study`);
  }
  const primary = contrast(palette.signal, palette["signal-foreground"]);
  assert(primary >= 4.5, `${theme}: primary text only ${primary.toFixed(2)}:1`);
  // Focus uses signal-ink; signal is the decorative/primary fill token.
  assert(css.includes("--ring: var(--signal-ink)"), "Focus token must use signal-ink");
  for (const bg of ["bg", "surface", "surface-2"]) assert(contrast(palette["signal-ink"], palette[bg]) >= 3, `${theme}: focus ring contrast`);
  console.log(`${theme}: 21 text pairs and study hover pass (minimum ${minimum.toFixed(2)}:1); primary ${primary.toFixed(2)}:1; focus passes.`);
}
