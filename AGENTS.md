# AGENTS.md – Generative AI-Based Development Guidelines

This file provides guidelines and the most important rules for generative AI assistants (e.g., Copilot, ChatGPT, etc.) working on this project. The goal is to keep development coherent, secure, and maintainable.

---

## 1. Core Principles

1. **Explain what you're doing**  
   For every generated code snippet, briefly describe why it's needed and how it fits into the existing structure.

2. **Follow project conventions**
   - TypeScript, ES module, `strict` mode
   - Pure functions for domain logic (no DOM, no global state)
   - DOM operations exclusively in `src/ui/render.ts`
   - localStorage handling exclusively in `src/domain/state.ts`

3. **Don't create new dependencies**  
   The project is intentionally lightweight: only TypeScript, esbuild, Vitest, Playwright. New packages only when justified, and consistent with the remaining functionality.

4. **Tests are mandatory**  
   Every new feature or significant modification must include a unit test (`*.spec.ts` under `src/`). Integration tests are written in Gherkin (`features/*.feature`) and executed with Playwright BDD.

5. **Don't write overengineered solutions**  
   The project is a static, simple web application. Don't introduce complex state management libraries, backends, databases, etc.

---

## 2. Architecture and File Structure

```
src/
  domain/        # business logic, pure functions
  ui/            # DOM rendering
  utils/         # helper functions (date, DOM)
  app.ts         # event handling, state orchestration
  main.ts        # entry point
  constants.ts   # constants
  index.html     # HTML entry
  styles.css     # styles
features/        # Gherkin feature files (integration tests)
  step_definitions/  # Playwright step definitions
```

- **Domain layer**: all functions are pure, no side effects.
- **UI layer**: rendering only, no business logic.
- **App layer**: connects the two, handles events.

---

## 3. Coding Style

- **Naming**: camelCase for functions and variables, PascalCase for types.
- **Comments**: short, concise comments in Hungarian or English.
- **Error handling**: prefer `try/catch` for localStorage operations, but in domain logic prefer pure functions that throw errors.
- **Imports**: always with `.js` extension (TypeScript ES module).

---

## 4. Testing Guidelines

- **Unit tests**: for every new domain function.
- **Mock**: use mock objects for Calendar, Prediction types.
- **Integration tests**: written in Gherkin (`features/*.feature`), executed with Playwright BDD.
- **Test suites**:
  - **Smoke tests** (`@smoke` tag): core elements and critical flows (page load, tabs, basic logging).
  - **Functional tests**: exhaustive coverage of all features.
- **Running**: `npm test` (Vitest), `npm run test:integration` (all Playwright), `npm run test:smoke` (smoke only), `npm run test:functional` (functional only).

---

## 5. Build and Development

- **Build**: `npm run build` → `dist/bundle.js`
- **Typecheck**: `npm run typecheck`
- **Serve**: `npm run serve` → http-server from the `dist/` folder
- **Local CI equivalent**: `npm run check` → typecheck + build + unit tests

### CI gate

`.github/workflows/ci.yml` runs on every pull request to `main` (and on pushes to
`main`) and its two jobs — `checks` (typecheck, build, unit tests) and
`integration-tests` (full Playwright BDD suite) — are required status checks in
the "Protect main" ruleset. A branch therefore cannot be merged while any of
them fails. Before pushing, run `npm run check` and, if UI/domain behaviour
changed, `npm run test:integration`. When adding a new job to `ci.yml`, also add
its name to `required_status_checks` (see README.md → "CI és branch protection").

---

## 6. Data Handling

- **localStorage**: all data is stored under `STORAGE_KEY`.
- **Schema validation**: always validate incoming data in the `loadState()` function.
- **Don't store sensitive data** (e.g., personal information).

---

## 7. General Rules for AI Assistant Usage

1. **Ask if you're unsure**  
   If the purpose or context of a feature is unclear, ask the user before writing code.

2. **Don't write too much code at once**  
   A generated code snippet should be easy to review and test.

3. **Follow existing patterns**  
   If the project already has a similar feature, follow its pattern.

4. **Don't use outdated APIs**  
   Verify that the TypeScript, DOM, Vitest, Playwright versions used are supported.

5. **Don't create new config files**  
   The project is intentionally minimalist. New config only when justified.

---

## 8. Example: Adding a New Feature

### Step 1: Describe the feature in Gherkin

```gherkin
# features/newFeature.feature
Feature: Weekly absence rate calculation
  Scenario: Calculate average weekly absence
    Given I have logged 10 hours of absence
    And the school year has 100 active days
    When I calculate the weekly absence rate
    Then the result should be 0.5 hours per week
```

### Step 2: Implement the domain logic

```typescript
// src/domain/newFeature.ts
import type { Calendar, LogItem } from "./types.js";

/**
 * Calculate the average absence rate per week.
 */
export function avgWeeklyAbsence(cal: Calendar, logs: LogItem[]): number {
  if (!cal.totalActive || !logs.length) return 0;
  const totalHours = logs.reduce((s, x) => s + Number(x.hours), 0);
  const weeks = Math.ceil(cal.totalActive / 5);
  return totalHours / weeks;
}
```

### Step 3: Write unit tests

```typescript
// src/domain/newFeature.spec.ts
import { describe, it, expect } from "vitest";
import { avgWeeklyAbsence } from "./newFeature.js";
import type { Calendar, LogItem } from "./types.js";

describe("avgWeeklyAbsence", () => {
  it("returns 0 for empty logs", () => {
    const cal: Calendar = {/* mock */} as Calendar;
    expect(avgWeeklyAbsence(cal, [])).toBe(0);
  });

  it("calculates average correctly", () => {
    const cal: Calendar = { totalActive: 100 } as Calendar;
    const logs: LogItem[] = [{ date: "2026-09-01", hours: 10 }];
    expect(avgWeeklyAbsence(cal, logs)).toBeCloseTo(0.5);
  });
});
```

### Step 4: Add step definitions for the Gherkin scenario

```typescript
// features/step_definitions/steps.ts
Given("I have logged {int} hours of absence", async function (hours: number) {
  await this.page.fill('input[type="number"]', hours.toString());
  await this.page.locator('button:has-text("Add")').click();
});

Given("the school year has {int} active days", async function (days: number) {
  // Configure school year or mock the state
});

When("I calculate the weekly absence rate", async function () {
  // Trigger the calculation (may be automatic or via button)
});

Then(
  "the result should be {float} hours per week",
  async function (expected: number) {
    const result = this.page.locator(".weekly-rate");
    await expect(result).toHaveText(expected.toString());
  },
);
```

---

## 9. Commit Message Conventions

Use **Conventional Commits** for all commit messages. This keeps the history readable and enables automated tooling.

Format:

```
<type>(<optional scope>): <description>

[optional body]

[optional footer(s)]
```

Allowed types:

- `feat`: a new feature
- `fix`: a bug fix
- `docs`: documentation only changes
- `style`: formatting, missing semicolons, etc.; no code change
- `refactor`: code change that neither fixes a bug nor adds a feature
- `perf`: code change that improves performance
- `test`: adding missing tests or correcting existing tests
- `chore`: changes to the tooling, build process, or auxiliary tools
- `ci`: changes to CI configuration files and scripts
- `build`: changes that affect the build system or external dependencies
- `revert`: reverts a previous commit

Examples:

- `feat(domain): add avgWeeklyAbsence helper`
- `fix(ui): correct absence rate rendering`
- `docs: update AGENTS.md with commit conventions`

Rules:

- Use the imperative mood in the description ("add", not "added" or "adds").
- Keep the first line concise (preferably under 72 characters).
- Use the body for longer explanations, if needed.
- Reference issues or tickets in the footer when relevant (e.g., `Closes #123`).

---

## 10. Summary

The project is a simple but well-structured web application. The task of generative AI assistants is to extend functionality securely and maintainably, following existing patterns. It's important to use pure functions, write tests, follow conventions, and use Conventional Commits for all changes.
