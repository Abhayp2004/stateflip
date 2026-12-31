---
'stateflip': patch
---

Stop the matrix and coverage report from passing components they never measured, and make two modifiers match what browsers do.

- Matrix cells with no `data-stateflip-id` on screen show `?` instead of counting as clean, and the coverage report names the states it could not measure.
- The matrix also reports text that spills outside its box, not only text that is clipped.
- Viewport presets now drive `@media` width rules and `matchMedia`, so breakpoints apply.
- Forced colors blackens every painted surface, so text no longer ends up white on white.
