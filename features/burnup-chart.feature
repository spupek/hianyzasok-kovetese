Feature: Burn-up chart for cumulative absence hours
  As a user tracking absences
  I want to see a burn-up chart overlay on the time bar (gauge)
  So that I can visualize how my cumulative absence hours progress toward the limit

  The chart is an SVG overlay inside the gauge container. It is only rendered
  while the "log" tab is active and at least one absence is logged.
  Axes: horizontal = calendar dates of the school year, vertical = cumulative
  logged hours from 0 to the 250h limit. Values above the limit are clamped
  to the limit line. The area fill under the curve uses a green→amber→red
  gradient depending on how much of the 250h limit has been used.

  Background:
    Given I open the application

  Scenario: Burn-up chart is hidden when no absences are logged
    When I open the "log" tab
    Then the burn-up chart should not be visible

  Scenario: Burn-up chart appears when absences are logged
    When I open the "log" tab
    And I add 5 hours of absence
    Then the burn-up chart should be visible

  Scenario: Burn-up chart shows markers for each logged day
    When I open the "log" tab
    And I add 3 hours of absence on "2026-09-15"
    And I add 4 hours of absence on "2026-09-20"
    Then the burn-up chart should show 2 markers

  Scenario: Burn-up chart markers are positioned correctly
    When I open the "log" tab
    And I add 10 hours of absence on "2026-09-15"
    Then the first marker should be at horizontal position corresponding to "2026-09-15"
    And the first marker should be at vertical position corresponding to 10 hours

  Scenario: Burn-up chart shows cumulative values
    When I open the "log" tab
    And I add 5 hours of absence on "2026-09-15"
    And I add 3 hours of absence on "2026-09-20"
    Then the second marker should be at vertical position corresponding to 8 hours

  Scenario: Burn-up chart has area fill under the curve
    When I open the "log" tab
    And I add 5 hours of absence
    Then the burn-up chart should have an area fill

  Scenario: Burn-up chart area fill uses a progress-based gradient color
    When I open the "log" tab
    And I add 200 hours of absence in total
    Then the burn-up chart area fill should use a red-tinted gradient color

  Scenario: Burn-up chart respects the limit
    When I open the "log" tab
    And I add 300 hours of absence in total
    Then the burn-up chart markers should be clamped to the limit of 250 hours

  Scenario: Burn-up chart is visible on the log tab only
    When I open the "log" tab
    And I add 5 hours of absence
    And I open the "summary" tab
    Then the burn-up chart should not be visible

  Scenario: Burn-up chart updates when absences are removed
    When I open the "log" tab
    And I add 5 hours of absence
    And I remove the first absence entry
    Then the burn-up chart should not be visible

  Scenario: Burn-up chart shows estimation point when prediction is available
    When I open the "log" tab
    And I add 10 hours of absence on "2026-09-15"
    And I add 15 hours of absence on "2026-09-20"
    Then the burn-up chart should show an estimation marker

  Scenario: Burn-up chart estimation is connected to last point with dotted line
    When I open the "log" tab
    And I add 10 hours of absence on "2026-09-15"
    And I add 15 hours of absence on "2026-09-20"
    Then the burn-up chart should have a dotted estimation line

  Scenario: Burn-up chart estimation marker shows expected hours
    When I open the "log" tab
    And I add 10 hours of absence on "2026-09-15"
    And I add 15 hours of absence on "2026-09-20"
    Then the burn-up chart estimation marker should have data attributes

  # ---- Tooltips ----
  # Every marker (circle, diamond, triangle) carries a pre-computed
  # data-tooltip attribute with the date, accumulated hours and the
  # percentage of the limit. Hovering shows a custom HTML tooltip.

  Scenario: Burn-up chart markers carry tooltip data
    When I open the "log" tab
    And I add 10 hours of absence on "2026-09-15"
    Then the first marker tooltip should contain "2026.09.15"
    And the first marker tooltip should contain "10"
    And the first marker tooltip should contain "%"

  Scenario: Burn-up chart estimation markers carry tooltip data
    When I open the "log" tab
    And I add 10 hours of absence on "2026-09-15"
    And I add 15 hours of absence on "2026-09-20"
    Then the estimation marker tooltip should contain "%"

  Scenario: Hovering a marker shows the custom tooltip
    When I open the "log" tab
    And I add 10 hours of absence on "2026-09-15"
    Then the burn-up tooltip should be hidden
    When I hover the first burn-up marker
    Then the burn-up tooltip should be visible
    And the burn-up tooltip should contain "2026.09.15"

  # ---- Extension: recent-only extrapolation ----
  # A second estimation overlay based ONLY on the recent absence window
  # (last 25 active days). It shows how the current (possibly accelerating)
  # absence frequency would impact the end-of-year total, independently of
  # the full-year blended prediction.

  Scenario: Recent extrapolation is hidden when no absences are logged
    When I open the "log" tab
    Then the recent extrapolation should not be visible

  Scenario: Recent extrapolation appears when absences are logged
    When I open the "log" tab
    And I add 5 hours of absence
    Then the recent extrapolation should be visible

  Scenario: Recent extrapolation is hidden on non-log tabs
    When I open the "log" tab
    And I add 5 hours of absence
    And I open the "summary" tab
    Then the recent extrapolation should not be visible

  Scenario: Recent extrapolation uses only recent data
    When I open the "log" tab
    And I add 100 hours of absence on "2026-09-15"
    And I add 2 hours of absence on "2026-12-10"
    Then the recent extrapolation value should be based only on the recent absence window
    And the recent extrapolation value should be lower than the full-year estimation value

  Scenario: Recent extrapolation reflects an accelerating trend
    When I open the "log" tab
    And I add 1 hours of absence on "2026-09-15"
    And I add 1 hours of absence on "2026-10-15"
    And I add 8 hours of absence on "2026-12-01"
    And I add 8 hours of absence on "2026-12-08"
    Then the recent extrapolation value should be higher than the full-year estimation value

  Scenario: Recent extrapolation is connected to the last logged point with a dotted line
    When I open the "log" tab
    And I add 10 hours of absence on "2026-09-15"
    And I add 15 hours of absence on "2026-12-10"
    Then the recent extrapolation should have a dotted line from the last logged point

  Scenario: Recent extrapolation marker shows expected hours
    When I open the "log" tab
    And I add 10 hours of absence on "2026-09-15"
    And I add 15 hours of absence on "2026-12-10"
    Then the recent extrapolation marker should have data attributes

  Scenario: Recent extrapolation marker is visually distinct from the full-year estimation marker
    When I open the "log" tab
    And I add 10 hours of absence on "2026-09-15"
    And I add 15 hours of absence on "2026-12-10"
    Then the recent extrapolation marker should have a different shape or style than the full-year estimation marker

  Scenario: Recent extrapolation respects the limit
    When I open the "log" tab
    And I add 240 hours of absence on "2026-12-01"
    And I add 20 hours of absence on "2026-12-10"
    Then the recent extrapolation marker should be clamped to the limit of 250 hours

  Scenario: Recent extrapolation is hidden when the recent window has no data
    When I open the "log" tab
    And I add 10 hours of absence on "2026-09-15"
    Then the recent extrapolation should not be visible

  Scenario: Recent extrapolation updates when absences are removed
    When I open the "log" tab
    And I add 10 hours of absence on "2026-09-15"
    And I add 15 hours of absence on "2026-12-10"
    And I remove the absence entry on "2026-12-10"
    Then the recent extrapolation should not be visible

  # ---- Missed-hours bar (second diagram) ----
  # The lower gauge bar shows the progress of hours (0..250). Besides the
  # full-year expected overlay, it also carries the recent-window estimate
  # (violet marker), each in its own toggleable group.

  Scenario: The missed-hours bar shows the recent estimate
    When I open the "log" tab
    And I add 10 hours of absence on "2026-09-15"
    And I add 15 hours of absence on "2026-12-10"
    Then the recent estimate on the missed-hours bar should be visible

  Scenario: The recent estimate is hidden on the missed-hours bar when the recent window has no data
    When I open the "log" tab
    And I add 10 hours of absence on "2026-09-15"
    Then the recent estimate on the missed-hours bar should not be visible

  Scenario: The recent estimate on the missed-hours bar is visually distinct from the full-year estimate
    When I open the "log" tab
    And I add 10 hours of absence on "2026-09-15"
    And I add 15 hours of absence on "2026-12-10"
    Then the recent estimate on the missed-hours bar should use a different color than the full-year estimate

  # ---- Legend toggles ----
  # The two prediction overlays (full-year estimate, recent extrapolation)
  # can collide. A legend of clickable chips below the gauge lets the user
  # hide/show each overlay independently – in both the burn-up chart and
  # the missed-hours bar. The choice is not persisted.

  Scenario: Legend chips appear when predictions are available
    When I open the "log" tab
    And I add 10 hours of absence on "2026-09-15"
    And I add 15 hours of absence on "2026-12-10"
    Then the burn-up legend should show 2 chips

  Scenario: Legend chips are hidden when no absences are logged
    When I open the "log" tab
    Then the burn-up legend should not be visible

  Scenario: Toggling off the full-year estimate hides its marker
    When I open the "log" tab
    And I add 10 hours of absence on "2026-09-15"
    And I add 15 hours of absence on "2026-12-10"
    And I toggle off the "full" prediction chip
    Then the full-year estimation marker should be hidden
    And the recent extrapolation should be visible
    And the full-year estimate on the missed-hours bar should be hidden
    And the recent estimate on the missed-hours bar should be visible

  Scenario: Toggling off the recent extrapolation hides its marker
    When I open the "log" tab
    And I add 10 hours of absence on "2026-09-15"
    And I add 15 hours of absence on "2026-12-10"
    And I toggle off the "recent" prediction chip
    Then the recent extrapolation should not be visible
    And the burn-up chart should show an estimation marker
    And the recent estimate on the missed-hours bar should not be visible

  Scenario: Toggling a prediction chip back on restores its marker
    When I open the "log" tab
    And I add 10 hours of absence on "2026-09-15"
    And I add 15 hours of absence on "2026-12-10"
    And I toggle off the "recent" prediction chip
    And I toggle on the "recent" prediction chip
    Then the recent extrapolation should be visible
    And the recent estimate on the missed-hours bar should be visible

  Scenario: Toggled-off chip is visually marked
    When I open the "log" tab
    And I add 10 hours of absence on "2026-09-15"
    And I add 15 hours of absence on "2026-12-10"
    And I toggle off the "full" prediction chip
    Then the "full" prediction chip should be marked as off