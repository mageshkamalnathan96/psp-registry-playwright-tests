@bdd
Feature: PSP registration application
  As a registration analyst
  I want to submit a payment service provider's application
  So that it can be reviewed against the registration rules

  Background:
    Given I am signed in as an "analyst"

  @smoke
  Scenario: Submit a complete application that holds funds
    When I start a new application
    And I enter a valid application that holds funds with "Trust account" safeguarding and annual volume 12000000
    And I submit the application
    Then I see the confirmation "Application submitted."
    And the application status is "Submitted"
    And the risk rating is "High"
    And the API returns the application with status "SUBMITTED"

  Scenario Outline: Risk rating follows the volume and funds-holding rules
    When I submit through the API an application with activity "<activity>" and annual volume <volume>
    Then the stored risk rating is "<rating>"

    Examples:
      | activity                | volume   | rating |
      | Holding funds           | 10000001 | High   |
      | Holding funds           | 50000    | Medium |
      | Clearing or settlement  | 1000001  | Medium |
      | Clearing or settlement  | 1000000  | Low    |

  Scenario: Required fields are explained when the form is empty
    When I start a new application
    And I submit the application
    Then I see the error summary
    And the field "businessNumber" shows "Business number must be exactly 9 digits."
