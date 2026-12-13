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