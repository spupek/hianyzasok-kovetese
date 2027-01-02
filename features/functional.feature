Feature: Functional tests – exhaustive coverage
  Scenario: Data persistence across page reloads
    Given I open the application
    When I open the "log" tab
    And I add 5 hours of absence
    And I reload the page
    Then the log total should be "5"
    And the log list should contain one entry

  Scenario: Vacation period management
    Given I open the application
    When I open the "vacations" tab
    And I add a new vacation
    Then the vacation table should contain one more row

  Scenario: Clear all data with two-click confirmation
    Given I open the application
    When I open the "log" tab
    And I add 3 hours of absence
    And I click the clear data button
    Then the clear button should ask for confirmation
    When I click the clear data button
    Then the log total should be "0"
    And the log list should be empty

  Scenario: Summary mode updates the total
    Given I open the application
    When I open the "summary" tab
    And I set the summary hours to 42
    Then the summary input should show "42"

  # The test browser locale is pinned to hu-HU (see playwright.config.js),
  # so the first visit auto-detects Hungarian.
  Scenario: Language is auto-detected, switchable, and persisted
    Given I open the application
    Then the header title should be "Tanév és mulasztott tanórák követése"
    And the language selector should show "Magyar"
    When I select the "English" language
    Then the header title should be "Tracking the school year and missed lessons"
    And the language selector should show "English"
    When I reload the page
    Then the header title should be "Tracking the school year and missed lessons"
    And the language selector should show "English"

  Scenario: The language setting is not part of the export file
    Given I open the application
    When I select the "English" language
    And I opened the export dialog
    And I click "Export file"
    Then the export file should not contain any language setting