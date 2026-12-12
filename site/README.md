# StateFlip v2 site

Editorial site and interactive docs for **StateFlip v0.1**, a React dev tool for forcing loading, empty, error, success, and partial states in your real app.

> No stories. In your real app. One shortcut.

This repository contains the website and its working demonstration engine. The npm package is separate.

## Development

```bash
npm install
npm run dev
npm run lint
npm run build
```

Production builds use Next.js’s webpack backend and the existing Tailwind loader; development retains Turbopack. No additional build dependencies are needed.

The dev server uses port 43127. To bind only to loopback, run `npm run dev -- --hostname 127.0.0.1`.

## Routes

- `/`: live UserList, keyboard-accessible state switcher, sticky implementation walkthrough, state gallery, interactive page-condition previews, installation command.
- `/docs`: quickstart, indexed scroll-spy navigation, Shiki code blocks, API reference, production and sharing guidance.
- `/playground`: Harbor demo app with Team, Profile, and Feed; the working draggable Shadow DOM overlay.

Press **Ctrl + Shift + U** to open the overlay. Focus its move handle and use arrow keys to move it; Shift increases the distance. Escape closes it. Forced states and page conditions persist in share URLs.

## Visual system

Geist Sans and Geist Mono through `next/font/local`, using the variable Latin font files included in the installed Next.js package. This keeps builds independent of Google Fonts. A 1360px, 12-column frame with 24px gutters (16px on mobile), hairline separators, mostly square geometry, and 2px/6px control/panel radii. Display type reaches 184px; section headings reach 76px. All theme values live in `src/app/globals.css`.

| Token | Dark | Light |
| --- | --- | --- |
| Background | `#0A0A09` | `#F3F0E9` |
| Surface | `#101010` | `#FBF9F4` |
| Raised surface | `#171715` | `#ECE8DF` |
| Foreground | `#EDEAE3` | `#12110F` |
| Muted | `#9A968D` | `#5F5B53` |
| Subtle text | `#8F8B82` | `#6B665D` |
| Signal | `#FF4D14` | `#D13705` |
| Signal text | `#FF693B` | `#B93005` |

Motion uses short ease-out transitions and a single entrance trace. State transitions use a spring with zero bounce. Reduced motion removes translation, blur, drawing, and staged entrances. No continuous animation.

## Verification

```bash
node scripts/verify-palette.mjs
npm run build
npm run lint
# With a running server and Playwright Chromium installed:
npm run screenshots
```

The screenshot script waits for `document.body.dataset.hydrated === "1"`. `SHOT_DIR` changes the screenshot directory; `ARTIFACT_DIR` optionally writes a second copy for CI. `PLAYWRIGHT_BASE_URL` changes the server address and `PLAYWRIGHT_CHANNEL=chrome` uses an installed Chrome instead of bundled Chromium.

The adapted Klyv floating panel retains pointer dragging, keyboard nudging, viewport clamping, position persistence, and non-modal focus behavior. The old particle hero, amber theme, roadmap/comparison sections, and unused copied UI components have been removed. No new dependencies.
