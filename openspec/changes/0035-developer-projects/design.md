# Design

## Data
`Aqar Project` holds the facts, photos, brochure and payment steps. A unit is an `Aqar Property` with `project`, `unit_number`, `floor` and `unit_status`, so units keep the existing media, portal and lead features. `CRM Lead.custom_project` names the project of an enquiry; for a unit it is taken from the unit, never from the visitor.

## Publishing
- *Publish* stores an approved copy (`public_snapshot`). Visitors see that copy, so later edits stay private until the project is published again.
- Availability is the exception: it is live. A sold unit shows no price and leaves the portals.
- Publishing needs a description, city and area, a licence or permit number, a photo, a unit, a price and size on every unit, payment steps that add up to 100%, and a verified company. The server names what is missing; the website only words it.
- Owners and managers publish. Another company gets the same answer for a hidden project as for one that does not exist.

## Web
- The project page is read fresh on every visit. The list, like the homes list, is read again once a minute.
- The id at the end of a project's address decides the page, so an address survives a rename.
- `/projects`, the menu items and the workspace pages exist only in live mode.

## Limits
200 projects, 500 units and 30 photos per project, 20 payment steps, 10 MB per file, 2 MB per spreadsheet. **The owner has not approved these numbers.**
