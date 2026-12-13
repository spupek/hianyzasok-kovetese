# Integration tests for data export / import (Gherkin, Playwright BDD)
#
# Conventions used in this file:
# - "Fresh default data" means: empty logs, summaryHours = 0, and the default
#   2026/2027 school configuration (default schoolStart/schoolEnd and the
#   default Hungarian vacation list).
# - Export files used in import scenarios are created by exporting all groups
#   from an instance seeded with the data described in the Given clause
#   (i.e. a real app export, not a hand-made fixture).
# - "The existing data is unchanged" is verified by comparing the log list,
#   vacation list, and school dates shown in the app against the state before
#   the action.
# - Import errors are shown as a toast message in the app header area.
# - A group counts as "present" in a file when its key exists with a valid
#   shape: an array for logs/vacations (an empty array still counts as
#   present, so an empty vacation list can be reproduced on import) or an
#   object with both schoolStart and schoolEnd for schoolConfig.
# - The "Export file" button is enabled when at least one selected group is
#   checked; an empty group (e.g. no vacations) may still be exported so the
#   exact setup can be reproduced on import.

Feature: Export and import of absence data and configuration
  As a user I want to move my absence data or configuration to another
  computer, so that I do not lose anything when switching devices.

  Background:
    Given the application is loaded with fresh default data

  # ---------- EXPORT ----------

  Scenario: Opening the export dialog
    When I click the "Export" button
    Then an export dialog is shown
    And the export dialog lists three checkboxes: "Logs", "Vacations", "School start/end"
    And all three checkboxes are preselected
    And the dialog has an "Export file" button and a "Cancel" button

  Scenario: Canceling the export changes nothing
    Given I opened the export dialog
    When I click "Cancel"
    Then the export dialog is closed
    And no file is downloaded
    And the existing data is unchanged

  Scenario: Exporting only the selected groups
    Given I opened the export dialog
    When I deselect "Vacations"
    And I click "Export file"
    Then a file named "hianyzas-export-<current local date YYYY-MM-DD>.json" is downloaded
    And the file contains "version": 1
    And the file contains the "logs" group with the log entries and the "summaryHours" total
    And the file contains the "schoolConfig" group
    And the file does not contain the "vacations" group

  Scenario: Export action disabled when no group is selected
    Given I opened the export dialog
    When I deselect every checkbox
    Then the "Export file" button is disabled

  Scenario: Exporting an empty vacation list
    Given I have removed all vacations
    And I opened the export dialog
    When I click "Export file"
    Then the downloaded file contains the "vacations" group as an empty array

  Scenario: Exported file content is valid
    Given I have existing logs and a custom school configuration
    And I opened the export dialog
    When I click "Export file"
    Then the downloaded file contains every log entry with its date and hours
    And the downloaded file contains the current schoolStart and schoolEnd dates

  # ---------- IMPORT: FILE SELECTION & VALIDATION ----------

  Scenario: Importing a valid file shows the import dialog
    Given an export file created from an instance with logs, vacations, and a custom school configuration
    When I click the "Import" button
    And I select that file
    Then an import dialog is shown
    And the import dialog lists the same three checkboxes
    And the "Logs" checkbox is enabled
    And the "Vacations" checkbox is enabled
    And the "School start/end" checkbox is enabled
    And every enabled checkbox is selected by default

  Scenario: Groups missing from the file are disabled
    Given an export file created from an instance that has only logs
    And I deselected "Vacations" and "School start/end" during its export
    When I import that file
    Then the "Logs" checkbox is enabled
    And the "Logs" checkbox is selected
    And the "Vacations" checkbox is disabled
    And the "School start/end" checkbox is disabled

  Scenario: Importing an empty vacation list clears existing vacations
    Given I have existing vacations
    And an export file where the "Vacations" group is an empty array
    When I import that file
    Then the "Vacations" checkbox is enabled
    And the "Vacations" checkbox is selected by default
    When I confirm the import
    Then the existing vacations are replaced by the empty imported list

  Scenario: Rejecting a non-JSON file
    Given a text file that is not valid JSON exists
    When I import that file
    Then a toast error message is shown in the app header area stating the file could not be imported
    And no import dialog is shown
    And the existing data is unchanged

  Scenario: Rejecting a file without a version marker
    Given a JSON file without the "version" field exists
    When I import that file
    Then a toast error message is shown in the app header area stating the file could not be imported
    And no import dialog is shown
    And the existing data is unchanged

  Scenario: Importing a file with unknown extra fields
    Given an export file that contains a valid "logs" group and an extra unknown field "notes"
    When I import that file
    Then an import dialog is shown
    And the "Logs" checkbox is enabled
    And after confirming the import the unknown field is ignored and the logs are imported

  Scenario: Skipping invalid individual entries
    Given an export file where one log entry has an invalid date
    When I import that file
    Then an import dialog is shown with a warning stating how many entries were skipped
    And after confirming the import the valid log entries are imported

  Scenario: Skipping invalid vacation entries
    Given an export file where one vacation entry has an invalid date range
    When I import that file
    Then an import dialog is shown with a warning stating how many entries were skipped
    And after confirming the import the valid vacation entries are imported

  # ---------- IMPORT: REPLACE MODE ----------

  Scenario: Importing replaces the selected groups
    Given I have existing logs and vacations
    And an export file created from an instance with different logs and vacations
    When I import that file
    Then the import dialog shows a warning that importing will clear the existing logs and vacations
    When I confirm the import
    Then the existing logs are replaced by the imported logs
    And the existing vacations are replaced by the imported vacations
    And the school start/end dates match the imported file

  Scenario: Importing replaces only the selected groups
    Given I have existing logs and vacations
    And an export file created from an instance with different logs and vacations
    When I import that file
    And I deselect "Vacations" and "School start/end"
    When I confirm the import
    Then the existing logs are replaced by the imported logs
    And the existing vacations are unchanged
    And the school start/end dates are unchanged

  Scenario: Canceling the import changes nothing
    Given an export file created from an instance with logs, vacations, and a custom school configuration
    When I import that file
    And I click "Cancel" in the import dialog
    Then the import dialog is closed
    And the existing data is unchanged

  # ---------- IMPORT: APPEND MODE (LOGS ONLY) ----------

  Scenario: Appending logs keeps existing entries
    Given I have an existing log entry for 2026-09-01 with 3 hours
    And an export file with a log entry for 2026-09-01 with 5 hours and one for 2026-09-02 with 2 hours
    When I import that file
    Then the "Append instead of replace" option is visible
    And the "Append instead of replace" option is unselected by default
    When I enable the "Append instead of replace" option
    And I confirm the import
    Then the entry for 2026-09-01 has 5 hours (imported entry overwrites the existing one)
    And the entry for 2026-09-02 with 2 hours is added
    And the vacations and school configuration are unchanged

  Scenario: Appending logs with no duplicate dates adds all entries
    Given I have an existing log entry for 2026-09-01 with 3 hours
    And an export file with a log entry for 2026-09-03 with 4 hours
    When I import that file with the "Logs" checkbox selected and append enabled
    Then both log entries are present with their original hours

  Scenario: Append option is only available for logs
    Given an export file created from an instance with logs, vacations, and a custom school configuration
    When I import that file
    Then the "Append instead of replace" option is visible
    When I deselect "Logs"
    Then the "Append instead of replace" option is not visible

  Scenario: Append option is hidden when the file has no logs
    Given an export file created from an instance that has only vacations
    And I deselected "Logs" and "School start/end" during its export
    When I import that file
    Then the "Append instead of replace" option is not visible

  # ---------- PERSISTENCE ----------

  Scenario: Imported data survives a reload
    Given an export file created from an instance with logs, vacations, and a custom school configuration
    When I import that file with all checkboxes selected
    And I confirm the import
    And I reload the page
    Then the imported log entries are shown in the app
    And the imported vacations are shown in the app
    And the imported school start/end dates are shown in the app

  Scenario: Appended logs survive a reload
    Given I have an existing log entry for 2026-09-01 with 3 hours
    And an export file with a log entry for 2026-09-02 with 2 hours
    When I import that file with the "Logs" checkbox selected and append enabled
    And I confirm the import
    And I reload the page
    Then both log entries are still present

  # ---------- ROUND TRIP ----------

  Scenario: Export then import on a fresh instance restores all data
    Given an instance seeded with known logs, vacations, and school dates
    And I exported all groups from that instance
    When I import that file on a fresh instance with all checkboxes selected
    And I confirm the import
    Then the log entries, vacations, and school start/end dates shown in the app are identical to the source instance