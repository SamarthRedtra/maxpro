# 0025 — Agency feedback fixes (2026-12-06)

**Why:** an agency owner tested the live site end to end (14 screenshots). Prototype-era checks blocked real work: Arabic required everywhere, "fictional local setup" checkboxes, review ticks on every screen, and no next step. They also asked for a real verification (KYC) gate before anything reaches portals or ads.

**Requirements:** GEM-01 (signup, sign-in), GEM-02/03 (canonical facts; Arabic now optional), GEM-05 (readiness), GEM-08/09 (publishing), GEM-12 (ads), GEM-16 (WhatsApp), GEM-18 (admin review), GEM-21 (AI copy).

**Decisions (user, 2026-12-06)**
- aqar.local is local-dev for this work; production is deployed by the user.
- Reminders only inside WhatsApp's 24-hour window. The after-24h template is defined but not submitted to Meta.
- KYC gates portal publishing and ad submission only. Drafts, previews and WhatsApp sharing from the agent's own phone stay open, with or without a plan.

**Decisions Claude made (reversible)**
- English title and description complete a listing; Arabic is optional everywhere. The bot writes Arabic only when asked, by translating the saved English.
- WhatsApp sharing opens the agent's own WhatsApp (`wa.me/?text=`); no AqarPro number, template or opt-in is involved.
- KYC = CR, Computer Card and trade license (number + private file each), reviewed by a platform admin.
- Seven optional "overview" facts on Aqar Property, asked in one grouped chat message.
- One ad confirmation box instead of four (the server's four checklist keys are still enforced).

**Out of scope:** subscription plan details (the user will share them), a chat transcript mirror in the dashboard, Qatar Living lead intake (needs a partner agreement), broadcasting from the AqarPro number.
