# Ethanol Blend Calculator

A phone app for mixing pump gas and E85. It runs in the browser, installs to your home screen, and works with no signal after the first visit.

- **What do I add?** Pick a target blend, such as E30, and see how many gallons of E85 and pump gas to pump.
- **What will I get?** Enter the gallons you're adding and see the resulting blend.
- **Cars** remember your tank size, usual target and usual fuel.
- **History** remembers each fill-up, so the next one starts from the blend already in your tank.

Your cars and history stay on your device. There are no accounts and no tracking.

> **Check your car first.** Make sure your car and its tune support the blend you're aiming for. Cars that aren't built or tuned for high ethanol can run lean or be damaged. Octane figures are estimates, and real fuel varies.

## Install it on your phone

- **iPhone:** open the site in Safari, tap Share, then Add to Home Screen. Do this before saving cars, because the installed app and Safari keep separate data.
- **Android:** open the site in Chrome, tap the menu, then Add to Home screen or Install app.

## Run it on your computer

You need [Node.js](https://nodejs.org) 26 or a recent LTS version (22.12 or newer).

```sh
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Starts the app for development. Offline support is off in this mode. |
| `npm test` | Runs the tests |
| `npm run build` | Checks types and builds the finished site into `dist` |
| `npm run preview` | Serves the finished site, including offline support |

## Publish it

Every push to `main` runs the tests, then publishes to GitHub Pages if they pass. One-time setup: in the GitHub repository, open Settings, then Pages, and set Source to **GitHub Actions**.

People with the app already installed see an "Update available" prompt after you publish.

## How the math works

Ethanol is a volume-weighted average. Octane uses a linear molar blending model, because ethanol raises octane faster than a volume average suggests. The formulas are in [CLAUDE.md](CLAUDE.md), and the code is in [src/blend.ts](src/blend.ts).

Built with Vite, React and TypeScript.
