# 0025 design notes

| Area | Change | Code |
|---|---|---|
| Arabic optional | `canonical_missing` needs English only; `optional_missing` lists Arabic; card and prompt never call Arabic missing; `write_listing_copy(arabic_only)` translates the saved English (`gateway.translate_copy`), never overwrites it | `api/publishing.py`, `assistant/agent.py`, `ai/gateway.py`, web `canonical-property.ts`, `property-completeness.ts` |
| Overview facts | parking, contract_term, ac_type, kitchen, commission, utilities (Kahramaa), building_type: optional Selects; validated by `serializers.OVERVIEW` | `aqar_property.json`, `api/property.py`, `serializers.py`, web `gemini-product.ts`, wizard |
| KYC | `upload_verification_document` stores a private File attached to the agency; `submit_verification` requires numbers + the agency's own private files (Frappe dedups content, so ownership is checked on the File row, not the URL); `require_verified` guards `approve_and_queue`, `retry` and ad `submit-policy`; admin `verification_document` streams a file to platform admins; `decide_verification` approves or rejects | `api/organizations.py`, `utils/verification.py`, `api/publishing.py`, `api/campaigns.py`, `api/admin.py`, web `verification-kyc.tsx` |
| Ready to publish | Wizard step 3 lists required and recommended items with Fix links; "Mark ready & choose where to publish" waits for the server (`confirmProperty`) and opens Publish & Promote | `property-wizard.tsx`, `readiness.ts`, `frappe-store.ts` |
| Share on WhatsApp | Editable message (EN, AR if present), Send on WhatsApp (wa.me) + Copy; link only once a portal job is live | `publish-promote.tsx`, `share-message.ts` |
| Ads | One confirmation; blocker texts match the server, each with a Fix link | `campaign-engine.ts`, `api/campaigns.py` |
| Sign-in | Signup with a known email → conflict → "Sign in with a code" (email prefilled). Expired WhatsApp link → `/[locale]/link-expired` with "Get a new link on WhatsApp". `request_login_code` stays neutral | `api/organizations.py`, `api/session.py`, `auth-forms.tsx`, `link-expired.tsx` |
| Reminders | Hourly `assistant.reminders.run`: sessions quiet 2–22 h, mid-signup (step asked again) or with a draft still missing items; one per `reminder_key`; skips paused, suspended, kill switch, and sessions being processed (lease) | `assistant/reminders.py`, session fields `last_reminder_at`, `reminder_key` |
| Workspace | Subscription in the sidebar; verification banner and status; auto-refresh every 45 s / on focus; "Try again" instead of a stuck Loading | `workspace-shell.tsx`, `demo-provider.tsx` |

Bootstrap was measured on aqar.local at 0.01–0.31 s for agencies with WhatsApp drafts, so per-property query batching was not needed. The production "Request failed (500)" needs its Error Log traceback.
