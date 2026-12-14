@bdd
Feature: Reviewing registration applications
  As a reviewer
  I want to move applications through the review workflow
  So that every decision is recorded with an audit trail

  Background:
    Given an application has been submitted
    And I am signed in as a "reviewer"

  @smoke
  Scenario: Approve an application
    When I open the application
    And I start the review
    And I approve the application
    Then the application status is "Approved"
    And the history shows 3 entries

  Scenario: Reject an application with a reason
    Given the application is under review
    When I open the application
    And I reject the application with the reason "Safeguarding agreement not provided"
    Then the application status is "Rejected"
    And the latest history entry mentions "Safeguarding agreement not provided"

  Scenario: An application cannot skip the review step
    When I try through the API to change the status to "APPROVED"
    Then the API responds with status code 409
