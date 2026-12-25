# StateFlip frame system

Use the tokens in `src/app/globals.css`. The landing page adds local rules in `src/components/landing/`. Align text, examples and controls to the frame. Use empty space and hairlines to separate sections.

## Color

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--bg` | #F3F0E9 | #0A0A09 | Page and masthead |
| `--surface` | #FBF9F4 | #101010 | Code, demos and controls |
| `--surface-2` | #ECE8DF | #171715 | Inset groups and secondary fills |
| `--fg` | #12110F | #EDEAE3 | Main ink |
| `--fg-muted` | #5F5B53 | #9A968D | Body copy and labels |
| `--fg-subtle` | #6B665D | #8F8B82 | Metadata and comments |
| `--line` | 10% ink | 9% ink | Grid and dividers |
| `--line-strong` | 22% ink | 18% ink | Control boundaries and section rules |
| `--signal` | #FF4D14 | #FF4D14 | Primary fills and marks |
| `--signal-foreground` | #0A0A09 | #0A0A09 | Text on signal fills |
| `--signal-ink` | #B93005 | #FF693B | Accent text, annotation and focus |
| `--error` | #B33124 | #FF897D | Failure |
| `--success` | #276B4B | #7DD3A8 | Success |
| `--partial` | #73602D | #C2AD7B | Partial data |

The illustrated gallery keeps its own paper (#E9E5DC) and ink (#292A25) in both themes. Its study colors live in `editorial.css`.

## Geometry and depth

- Use a 4px rhythm. Common gaps and insets are 8, 12, 16, 20, 24 and 32px. Allow smaller optical adjustments for icons, keys and hairlines. Aim for 44px control targets.
- The 12-column frame caps at 1360px. Navigation, hero and stats cap at 1240px. The page gutter is 24px, dropping to 16px below 768px. Section padding uses `--section-space` from 96 to 176px at 12vw.
- Use 1px borders and square section edges. Controls use `--radius` (2px), also mapped to small and medium utilities. Large and extra-large utilities are 6px. Preserve shaped switches, circular avatars and the larger corners on the live preview and floating inspector.
- Use `--panel-shadow` sparingly for the floating inspector, transient feedback and framed preview. Use a 2px solid `--signal-ink` focus outline with 2px clearance. Inset it where an overflow edge would clip it.

## Type

| Role | Family | Size and line height |
| --- | --- | --- |
| Hero | Geist Sans, 550 | 6.65vw up to 94px at 1.02 on desktop |
| Section heading | Geist Sans, 500 | 36–76px at 0.98 |
| Docs and playground titles | Geist Sans, 500 | 44–80px at 0.98 and 48–80px at 0.95 |
| Body | Geist Sans | 14–16px at 1.6–1.8, hero lead up to 19px |
| Labels and code | Geist Mono | 11px uppercase labels at 1.6 with 0.06em tracking, 12px code at 1.9 |

Use the bundled Geist files. Reserve the Georgia serif stack for existing editorial emphasis and gallery titles.

## Interaction

Keep press feedback at 0.97 scale for 150ms. Crossfade demo states over 180ms with 4px of vertical travel. Use `--ease-out` (cubic-bezier(.23,1,.32,1)) for feedback. Animate transform and opacity only. Gate hover effects on hover support, keep keyboard focus visible and skip movement with reduced motion.
