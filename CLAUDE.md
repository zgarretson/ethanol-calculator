# Ethanol Blend Calculator

Mobile-first PWA for mixing pump gas and E85. Static site on GitHub Pages: no backend, accounts, analytics or paid services. Used one-handed at a gas pump, in bright sun, often with no signal.

The owner is not an experienced mobile developer. Explain choices in plain language. Ask before creating a repository or pushing.

## Commands

- `npm run dev`: dev server. The service worker is off here.
- `npm test`: Vitest, runs once. Single file: `npx vitest run src/blend.test.ts`
- `npm run typecheck`: types only
- `npm run build`: typecheck, then build to `dist`
- `npm run preview`: serve `dist`. Use this to test offline and updates.

`.github/workflows/deploy.yml` tests and builds every push and pull request, and deploys `main`.

## Structure

Logic is in pure `.ts` files with tests. UI is in `.tsx` files.

| File | Purpose |
|---|---|
| `src/blend.ts` | All fuel math. No UI, no rounding. |
| `src/form.ts` | Typed text to inputs, results and plain-language messages. Display rounding. |
| `src/garage.ts` | Rules for cars, fill-ups and carrying over the last blend |
| `src/storage.ts` | The only file that touches localStorage. One versioned record; drops damaged items on load. |
| `src/App.tsx` | Holds all state, picks the screen |
| `src/slider.ts` | Slider ranges, snapping and marks. Every slider sits under a number box for exact values. |
| `src/Calculator.tsx`, `src/FuelSheet.tsx` | Main screen: only what changes at each fill-up. The rest is in the "Tank and fuel" panel behind Edit. |
| `src/useScreen.ts` | Screens in browser history, so the phone's back button works |
| `src/theme.ts` | Applies Auto, Day or Night. Night colors are listed twice in `styles.css`; change both. |
| `src/viewport.ts` | Sizes the app to the visible area so the result stays above the keyboard |
| `src/UpdatePrompt.tsx` | Registers the service worker and offers updates |
| `vite.config.ts` | Build, manifest and offline settings |

## Formulas

Ethanol values are volume fractions, 0 to 1. Octane is US pump octane, (R+M)/2.

T, eT = tank gallons and ethanol. F = final gallons. A = F - T. eG, eE = ethanol in pump gas and E85. t = target.

```
E85 to add = (t*F - eT*T - eG*A) / (eE - eG)    limited to 0..A
gas to add = A - E85 to add
```

Mix mode is the volume-weighted average of the ethanol fractions.

Octane, with MOLAR_RATIO 2.43, ETHANOL_OCTANE 99.5 and E85_GASOLINE_OCTANE 84:

```
x(e) = 2.43*e / (2.43*e + (1 - e))
base(octane, e) = (octane - x(e)*99.5) / (1 - x(e))
H = average of each fuel's base octane, weighted by gallons * (1 - e)    E85 uses 84 directly
blend octane = (1 - x(e))*H + x(e)*99.5
```

## Rules to keep

- Round only for display: gallons 0.1, ethanol 0.1%, octane whole number.
- Nothing may show NaN or Infinity. Bad input returns a hint, not a number.
- 100% ethanol has no gasoline portion, so skip `base()` for it (it divides by zero).
- `FormState` holds raw text, so half-typed numbers survive.
- A blank tank octane means "estimate it". The estimate assumes the tank was mixed from the same pump gas and E85.
- `form.lastBlend` holds the unrounded last blend. It applies only while the tank ethanol box still shows its rounded value.
- If the shape of saved data changes, bump `VERSION` in `storage.ts` and convert old data. Unknown versions currently load as empty, which would lose people's cars.
- Keep URLs relative (`base: './'`). Don't add a manifest `id`: it resolves to the site root and would clash with other apps on the same github.io address.
- Never reload without asking. Updates go through the prompt.
- Look: plain and quiet. White page (near-black at night), large yellow E85 and black pump gas blocks, green accents, Figtree font (bundled, so it works offline), tabs at the bottom.
- Keep the main screen to two questions, fuel level and target blend. New settings go in the "Tank and fuel" panel or Settings.
- The fuel slider shows gallons above, E 1/2 F below, and the percent above the thumb.
- Only the slider's thumb responds to touch, so scrolling past one can't change a value.
- The main screen should fit without scrolling at 360x728, a small 1080p phone with the app installed.
- A blank "Fill to" box means full.
- Tap targets at least 44px. Inputs at least 16px text, or iPhones zoom in. Support light and dark.
- Always say "Estimated octane" (or "est." in tight lists).
- Keep dependencies few.

Out of scope for now: fuel prices, liters, accounts, cloud sync, app stores.
