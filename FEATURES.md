# Feature Inventory – Hiányzás Követő

Complete list of existing features in the absence tracking application.

## 1. Absence Tracking & Data Entry

- Manually adding number of hours of absence (summary mode)
- Manually adding absence as log including date and number of hours (detailed log mode)
- Quick-add preset buttons for common hour amounts (1-8 hours)
- Custom hour input for specific dates
- Date picker for selecting absence dates
- Quick-pick date chips (today, yesterday, recent active days)
- Increment/decrement buttons for adjusting logged hours per day
- Remove individual log entries
- Undo functionality for deleted log entries (5-second window)
- Hours are clamped to 1-24 per day
- Automatic accumulation when adding hours to existing date

## 2. Data Persistence

- Keeping data in localStorage
- Automatic saving on every state change
- Schema validation when loading from localStorage
- Clear all data with confirmation (two-click safety)
- Reset to default configuration

## 3. School Year Configuration

- Configurable school year start date
- Configurable school year end date
- Default 2026/2027 school year configuration
- Reset to default configuration button

## 4. Vacation/Holiday Management

- Possibility to add vacation periods
- Edit vacation name, start date, and end date
- Remove vacation periods
- Add new vacation/holiday entries
- Single-day holidays supported (start = end date)
- Default Hungarian school holidays pre-configured (őszi, téli, tavaszi szünet, etc.)
- Automatic validation (end date >= start date)

## 5. Calendar & Working Days Calculation

- Automatic exclusion of weekends (Saturday/Sunday)
- Automatic exclusion of configured vacation periods
- Calculation of total active teaching days
- Tracking of elapsed teaching days
- Week-based organization
- Month-based organization
- Seasonal weighting for absence prediction (higher in winter months)

## 6. Visualization - Dual Bar Gauge

- Showing the passed days in a bar (top bar - elapsed teaching time)
- Showing the absence hours in a bar (bottom bar - missed hours)
- Both bars same length to visualize if current missed hours are ahead of time
- Color-coded status (green = on track, red = ahead of schedule)
- Visual comparison of time elapsed vs. hours missed
- Today marker line connecting both bars
- Week markers and labels
- Month markers and labels
- Hour scale markers (every 5 and 10 hours)
- Vacation period markers on the timeline
- Predicted end-of-year projection shown as hatched area
- Recent-window estimate (last 25 active days) on the missed-hours bar, visually distinct from the full-year estimate
- Toggleable legend chips (below the gauge) show/hide both prediction overlays in the burn-up chart and on the missed-hours bar

## 7. KPI Dashboard

- Today's date display
- Elapsed teaching days (count and percentage)
- Missed hours (count and percentage of limit)
- Time-proportional allowed hours for today
- Dynamic status messages (OK, warning, danger)

## 8. Absence Limit & Thresholds

- Configurable absence limit (250 hours)
- Visual indicator when limit is exceeded
- Warning when absence rate exceeds time-proportional rate
- Margin calculation showing remaining buffer

## 9. Prediction System

- End-of-year absence prediction
- Empirical Bayes statistical model
- Recent 5-week trend analysis
- Recent-window extrapolation based only on the last 25 active days (burn-up chart overlay + missed-hours bar marker)
- Seasonal weighting (winter higher, summer lower)
- 85% confidence interval (compound Poisson band)
- Linear projection baseline
- Predicted limit hit date
- Daily/weekly absence rate calculation
- Remaining days calculation
- Safe weekly rate to stay under limit

## 10. Three-Tab Interface

- **Tab 1: Simple Summary** - Quick total hours input with slider and stepper buttons
- **Tab 2: Detailed Log & Prediction** - Full logging with date selection and prediction card
- **Tab 3: Vacation Settings** - Configure school year and holidays

## 11. Log Management

- Sorted log list (newest first)
- Total hours summary
- Count of logged days
- Visual indicators for:
  - Dates outside school year
  - Dates on weekends/vacations (inactive days)
- Per-entry hour adjustment (+/- buttons)
- Per-entry deletion

## 12. Status & Alert System

- Dynamic status messages based on current state
- Three severity levels: OK (green), Warning (yellow), Danger (red)
- Specific alerts for:
  - Limit exceeded
  - Ahead of schedule (missed hours > time-proportional)
  - On track (within time-proportional margin)
  - Prediction warnings (expected to exceed limit)
  - Recent-pace prediction alert: the last-25-school-days forecast reaching the
    limit gets its own danger alert (with estimated reach date); when the blended
    prediction already alerts, the recent-pace date is appended to that message
    instead of stacking a second alert

## 13. Internationalization (i18n)

- Hungarian and English language support
- Language auto-detected from the browser on first visit (fallback: Hungarian)
- Language selector in the header; the choice is persisted in localStorage
  under its own key and is deliberately excluded from export/import
- Translatable UI strings
- Parameterized messages
- Locale-aware date formatting (month names, weekday abbreviations)

## 14. Print Support

- Print button for A4 landscape
- Print-optimized styles (hides interactive elements)

## 15. User Experience Features

- Responsive tab navigation
- Visual feedback on interactions
- Confirmation dialogs for destructive actions
- Auto-save without explicit save button
- Empty state messages
- Tooltips and hints

## 16. Data Validation

- Date format validation (YYYY-MM-DD)
- Hours range validation (1-24 per day)
- Vacation date validation
- School year range validation
- Fallback to defaults on invalid data

## 17. Technical Features

- Pure functional domain logic
- Separation of concerns (domain/UI/app layers)
- Type-safe TypeScript
- Unit tests (Vitest)
- Integration tests (Playwright)
- ES modules
- No external dependencies (lightweight)

---

**Summary**: This is a comprehensive absence tracking system designed for Hungarian schools, with a focus on the 250-hour absence limit and predictive analytics to help students stay within acceptable absence thresholds.
