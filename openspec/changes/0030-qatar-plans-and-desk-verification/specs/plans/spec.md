## ADDED Requirements

### Requirement: Prices come from the server
The live website SHALL show only the plans and prices staff have marked for the website.

#### Scenario: Staff change a price
- **WHEN** staff save a new price
- **THEN** the pricing page shows it within about a minute

#### Scenario: The server cannot be reached
- **WHEN** the plans cannot be loaded
- **THEN** the page says so and shows no price

### Requirement: A company stays in its own plans
A company SHALL choose only plans made for its kind, and SHALL NOT choose Enterprise itself.

#### Scenario: An agency asks for Enterprise
- **WHEN** an agency opens Enterprise on its billing page
- **THEN** it can write to AqarPro on WhatsApp and cannot apply the plan

### Requirement: Verification can be decided in the desk
Staff SHALL be able to approve, send back or reject a company's papers from its *Aqar Verification* record.

#### Scenario: Approve
- **WHEN** staff press Approve and write a note
- **THEN** the company becomes verified on the website

#### Scenario: A company tries to verify itself
- **WHEN** a company member writes its own verification status through the data API
- **THEN** the change is refused
