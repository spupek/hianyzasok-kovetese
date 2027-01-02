# Tracking Absences

[Magyar változat / Hungarian version](README.md)

A static web application that helps track the school year and absences. Its
goal is to make student absences transparent and to provide a prediction of
the expected absences by the end of the school year.

The application is available at: https://spupek.github.io/hianyzasok-kovetese/

## Purpose of the project

The main goal is to let users (teachers, students, parents) easily keep track
of absences and see how much room they still have within the safe limits. The
application supports:

- **School year and calendar management**: the start and end of the school
  year, as well as vacations (autumn break, winter break, etc.) are
  configurable.
- **Absence logging**: absences can be logged in hours, with log editing and
  quick date pickers.
- **Prediction**: based on the logged data, it estimates the expected missed
  hours by the end of the school year using statistical methods (empirical
  Bayes, recent trend, seasonal weights), and also shows an 85% confidence
  band.
- **Visual feedback**: SVG-based gauges and status bars show how much teaching
  time has elapsed and how much of the 250-hour allowance has been used.

## Main features

- Simple summary view and detailed log view
- Prediction and alerts until the end of the school year
- Management of vacations and non-teaching days
- Data stored in the browser's `localStorage`
- Language selector (Hungarian / English): auto-detected on the first visit,
  the choice is stored under a separate `localStorage` key (outside
  export/import)

## Technology

- TypeScript, esbuild
- Vitest (unit tests), Playwright (integration tests)
- Static HTML/CSS/JS interface

## Commands

```bash
npm run build          # build
npm run typecheck      # type checking
npm test               # unit tests
npm run test:integration  # Playwright tests
npm run check          # typecheck + build + unit tests (equivalent of the CI "checks" job)
npm run serve          # build + local server
```

## CI and branch protection

`.github/workflows/ci.yml` checks every pull request and every push to `main`:
type checking, build, unit tests, and the full Playwright BDD suite. The names
of the two jobs are also the names of the required status checks:

- `checks` – typecheck, build, unit tests
- `integration-tests` – Playwright (smoke + functional)

Making them required blocks merging into `main` if either of them fails. The
setup lives in the repository settings (Settings → Rules → Rulesets).
