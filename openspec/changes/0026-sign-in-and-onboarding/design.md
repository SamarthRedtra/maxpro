# 0026 design notes

## Where it lives

| Area | Change | Code |
|---|---|---|
| Who is this | Mobile (Qatar by default, Arabic digits accepted) or email becomes one person. Mobile-only people get a placeholder address that is never shown or mailed | `utils/identity.py` |
| Codes | 6 digits, 10 minutes, 5 tries, 60 s between codes, 15-minute pause after 5. Stored hashed in the cache. 40 per hour per address | `utils/one_time_code.py` |
| Sign-in | `start` → `verify` → `signed-in`, `second-step`, `enrol-second-step` or `new`; `complete` creates the person, company and consents together | `api/auth.py` |
| Account | Contacts, password, two-step, other devices, marketing choices, saved homes, enquiries | `api/account.py`, `components/auth/account-page.tsx` |
| Two-step | Authenticator app, 8 single-use recovery codes, checked in `on_login` so no route skips it | `utils/two_factor.py` |
| Google, Apple | Hidden until keys exist | `api/social.py` |
| One flow, three places | Page, pop-up over a listing, and after an enquiry | `components/auth/{auth-flow,auth-page,auth-dialog}.tsx`, `components/public/{save-home,enquiry-form}.tsx` |
| Verification | Papers by account type, "more information" decision, one CR per company, support after 3 rejections | `api/organizations.py`, `api/admin.py`, `components/agency/verification-kyc.tsx` |
| WhatsApp | Type → company name (companies only) → email → code. Records consent; STOP withdraws it | `assistant/onboarding.py` |
| Trying it locally | `start` and `finish` | `aqarpro/sign_in_test.py` |

## Faults found while testing in a browser

| Fault | Fix |
|---|---|
| Nobody on the live site could send verification papers: commit `0d796570` removed the form from the page and deleted its styles | Restored in `organization-workspace.tsx` and `promotion.css` |
| Leaving the WhatsApp box empty hid the person's own enquiries, as if they had sent STOP | `consent.stopped_whatsapp` looks only at STOP |
| Changing an email rewrote every table, blocked others for a moment and cleared the cache, which dropped other people's half-finished sign-ins and reset wrong-try counters | No rename; `persistent_cache_keys` in `hooks.py` |
| Two people signing up together: one got "Request failed (500)" (MariaDB 12 cancels one write) | `command.retry_on_deadlock`; a row lock in `session._sign_in` |
| A damaged PDF showed "startxref not found" | Plain message |
| The CRM had no base currency, so every new company asked an outside service for a QAR to USD rate, and owner and company sign-up failed whenever it was down | QAR as base currency: `patches/v1_0/crm_base_currency.py`, also on install |
| Frappe allows 60 new users an hour on the whole site | Plain message; raise `throttle_user_limit` before a launch |

## How it compares with AQP-UJ-001

| Scenario | State |
|---|---|
| REG-01 enquiry without account, REG-02 and REG-03 seeker by email or mobile, REG-05 save then join, REG-06 WhatsApp | Works |
| REG-07 owner, REG-08 seeker becomes advertiser, REG-10 agency, REG-14 developer, REG-15 property manager | Works |
| REG-11 invitations, one company per CR, REG-20 review, more information, rejection | Works |
| REG-21 sign-in, lock-out, recovery | Works |
| REG-04 Google and Apple | Built, hidden, never tried with the real providers |
| REG-18 staff two-step | Built, switched off |
| B4 real SMS | Built, needs a gateway |
| D-UJ-05 no automatic trial | **Differs on purpose:** the user decided to keep the automatic Starter trial (2026-12-16) |
| B8 reminders before papers expire | Missing |
| REG-09 and REG-13 independent broker | Closed at launch, as the document says |
| REG-12 join request, REG-16 enterprise, REG-17 pilot import, REG-19 payments, REG-22 deletion and export | Missing. The document puts 12 and 22 in stage 2 |
