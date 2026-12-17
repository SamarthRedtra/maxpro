# 0026 — Sign-in and onboarding (2026-12-16)

**Why:** the user asked for the whole sign-in and registration flow to follow *User Registration & Onboarding Scenarios* (AQP-UJ-001, Draft v0.1), with fewer steps, on the website and in the WhatsApp assistant. Before this change the live site had no accounts for seekers, no mobile codes, no two-step sign-in and no account page. The company wizard had six steps.

**Requirements:** GEM-01 (sign-up, sign-in, roles, two-step), GEM-08/09 (what must be confirmed before publishing), GEM-16 (WhatsApp), GEM-18 (reviewing papers).

**Decisions (user, 2026-12-16)**
- The flow follows the AQP-UJ-001 document.
- Make it shorter, and change both the website and the backend.

**Decisions Claude made (reversible)**
- One entry for everyone: mobile or email, then a code, then one short form for new people. A password is optional and added later.
- The sign-up form asks owners nothing extra, and companies only their name. Country, plan and Arabic name are no longer asked there.
- The company name in Arabic is required at verification, because B5 asks for it. This differs from 0025, where Arabic is optional everywhere; listings stay English-only if the agency wants.
- Owners send a QID and title deed instead of company papers.
- Independent brokers cannot join, and advertisers must be in Qatar (`aqarpro_launch_country`). Existing broker accounts keep working.
- Changing an email no longer renames the Frappe User (`custom_current_email`).
- Two-step sign-in is optional for members. For platform staff it becomes mandatory with `aqarpro_require_staff_2fa`, which is off until someone turns it on.
- Browser-demo mode keeps its own sign-in pages.

**Out of scope:** payments (REG-19), joining by request and deletion or export (REG-12, REG-22, both stage 2), the enterprise and pilot routes (REG-16, REG-17), reminders before papers expire.
