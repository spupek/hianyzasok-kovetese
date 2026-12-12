Feature: Smoke tests – core elements
  @smoke
  Scenario: Application loads successfully
    Given I open the application
    Then the page title should contain "Hiányzás"
    And the tab navigation should be visible

  @smoke
  Scenario: Core tabs are accessible
    Given I open the application
    Then I should see three tabs
    When I click the "log" tab
    Then the "log" panel should be visible

  @smoke
  Scenario: Basic absence logging works
    Given I open the application
    When I open the "log" tab
    And I add 2 hours of absence
    Then the log total should be "2"
    And the log list should contain one entry