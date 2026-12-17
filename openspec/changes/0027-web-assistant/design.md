# 0027 design

## Parts

| Part | Where |
|---|---|
| Endpoints `assistant.status`, `ask`, `ask_public` | `aqarpro/api/assistant.py` |
| Tools, instructions, fixed answers | `aqarpro/assistant/web.py` |
| Model calls, key, privacy option | `aqarpro/ai/gateway.py` (shared with WhatsApp) |
| Chat for members and visitors | `apps/web/src/components/assistant/ai-chat.tsx` |

The browser sends the last 12 messages with each question. The server keeps only `user` and `assistant` text, runs at most five rounds of tools in 45 seconds, and returns text, cards, links and at most one proposal.

## What the AI may do

| | Member | Visitor |
|---|---|---|
| Read | Own agency's properties, enquiries, overview | Published homes |
| Change | Create a draft, change a draft | Nothing |
| Propose | Listing text, a reply to a customer | Nothing |

- Tools run as the signed-in person through the same commands as the pages, so roles and tenant checks are the same.
- A proposal is saved or copied only when the person presses the button. Nothing is published or sent.
- Customer names, phone numbers and emails are removed before anything goes to the AI.
- A customer's message is untrusted. Once the AI has read one, it cannot change a property in that turn.
- Links written by the AI are removed. Links come only from the server.

## Faults found while testing

| Fault | Fix |
|---|---|
| A failed AI call wrote the conversation to the Error Log, and in developer mode the API key too | `errors.log_failure` for AI, WhatsApp assistant, sign-in codes, social sign-in and invitations; `AqarUnavailableError` is not logged twice |
| Records numbered from a shared series failed when people saved at the same moment: of 8 at once, 1 succeeded | `org_command(retry=True)` on `property.create` and `submit_verification`, and a retry around website and portal enquiries. After: 160 of 160 |
| A site with no AI settings crashed instead of reporting "no AI" | `gateway.platform_provider` |
| Sign out could land on the sign-in page | `account-page.tsx` ignores the refusal while leaving |

## Limits

- Tested with a stand-in AI service only. No real model has answered yet, so tone, Arabic quality and tool choice are unproven.
- Other commands that create numbered records (connectors, partner feed logs) have no retry. They are rare and made by one person at a time.
- Errors from the older WhatsApp enquiry menu and analytics (`aqarpro/integrations`) still use Frappe's own logging, which adds local variables in developer mode.
