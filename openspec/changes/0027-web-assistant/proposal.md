# 0027 — The assistant on the website (2026-12-16)

**Why:** the assistant bubble in the workspace and on the public pages was a demo. With the real backend it could not read or change anything. The user asked to make it work.

**Requirements:** GEM-02/03 (property facts and bilingual copy), GEM-13 (enquiries), GEM-21 (AI copy), GEM-01 (roles). It follows `docs/41-whatsapp-ai-assistant.md` and change 0024: the AI makes drafts and proposals, people approve.

**Decisions (user)**
- Make the assistant on the website work.
- The Starter trial stays automatic (D-UJ-05).

**Decisions Claude made (reversible)**
- One AI key for WhatsApp, listing copy and the website: the one in Aqar Platform Settings (0024 chose OpenRouter).
- Without a key the suggested questions still work, answered from real data by fixed rules. Free typing is off and says why.
- The live site calls it "AqarPro AI", like the rest of the brand. The browser demo keeps its "MaxPro AI" demo.
- One answer by the AI counts as one of the plan's monthly assistant messages. Suggested questions answered by fixed rules are free.
- Visitors have no plan, so the whole site has a daily limit of 500 AI answers (`aqarpro_public_ai_daily_limit`).
- Conversations are not stored. They live in the open page and end with it.

**Out of scope:** photos and voice on the website, sending replies, publishing, campaigns, and streaming answers.
