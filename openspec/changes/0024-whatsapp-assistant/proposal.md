# 0024 — WhatsApp assistant (v1: agency staff)

**What this adds:** a MaxPro-owned WhatsApp number that people can message in English or Arabic to:
- create a MaxPro account and an agency;
- link an existing account or accept an invitation;
- turn rough text, voice notes, photos and location pins into **draft** properties.

The user's OpenRouter key powers it, through the existing OpenAI-compatible AI gateway.

**Requirements:** GEM-01 (signup, membership), GEM-02/03 (canonical bilingual facts), GEM-04 (media), GEM-16 (official WhatsApp API, opt-out), GEM-21 (AI copy).

**Decisions** (made by the user on 2026-12-04)
- **Number:** one platform-owned number. Bots on agency-owned numbers come later.
- **Audience:** v1 serves agency staff only. Buyer and tenant chat and leads are v2.
- **Signup:** asks for the agency name, type and email, then a 6-digit code sent to that email. There are no passwords; access is through one-tap login links.
- **AI cost:** each plan gets a separate monthly assistant allowance. Starter 300, Pro 1,500, Agency 10,000: illustrative, pending approval. Chat does not use AI credits.
- **Approach:** hybrid. Onboarding is deterministic; the AI agent and its tools handle property work only.

**In scope**
- `whatsapp` app:
  - Capture media captions, location pins and button/list reply ids.
  - Media download.
  - Typing indicator.
- `aqarpro`:
  - The `Aqar WhatsApp Session` record and a dedicated `whatsapp_assistant` queue.
  - Onboarding and linking with email codes, invite join, and the commands.
  - The agent turn, with tools over `property.create`, `property.revise`, `property.attach_media` and `ai.generate_listing_copy`.
  - Voice transcription and map-link coordinates.
  - One-tap login links.
  - Plan allowance, rate limits and the kill switch.

**Out of scope**
- Buyer chat and leads; agency-owned numbers.
- Publishing, approving, or editing reviewed or published properties from chat.
- Inviting team members from chat; payments; proactive or template messages.
- Web UI changes.

**Scope conflicts recorded**
- `maxpro/AGENTS.md` "V3 prototype reality" still says there is no WhatsApp or AI connection. Change 0011 (Frappe backend) has already superseded that. This change adds a real WhatsApp and AI path, limited to drafts.
- `aqarpro/ai/gateway.py` currently promises that prompts contain only reviewed canonical facts. The assistant sends staff chat messages to the provider. To limit this, each request is sent with `data_collection: "deny"`, prompt bodies are not logged, and the Privacy and Terms text must be updated before launch.

**Launch prerequisites (user)**
- The Meta number, plus its webhook, verify token and app secret (`webhook_secret`).
- An OpenRouter key with a credit limit.
- Working outgoing email.
- Updated Privacy and Terms text.
- Approval of the allowance values and the support contact.

Design: [design.md](design.md). Tasks: [tasks.md](tasks.md).
