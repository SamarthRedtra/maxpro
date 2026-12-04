# WhatsApp Assistant v1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A MaxPro-owned WhatsApp number where agency staff sign up or link their account with an email code, then turn text, voice notes, photos and locations into draft properties.

**Architecture:**
- **whatsapp app:** gains caption, location and reply-id capture, media download and a typing indicator.
- **aqarpro:**
  - An `after_insert` hook queues one job per incoming message on a dedicated queue.
  - The job takes a per-sender lease, claims the unprocessed messages, then sends them to deterministic onboarding (`assistant/onboarding.py`) or to an AI tool loop (`assistant/agent.py`).
  - The agent's tools call the existing `@org_command` property functions as the linked user.

**Tech Stack:** Frappe 16 (Python 3, MariaDB, RQ on Redis), Frappe CRM, the `whatsapp` app (Meta Cloud API v26.0), OpenRouter (OpenAI-compatible `/chat/completions` and `/audio/transcriptions`), Pillow and requests (both already installed).

**Spec:** [design.md](design.md), [specs/whatsapp-assistant/spec.md](specs/whatsapp-assistant/spec.md)

## Global Constraints
- **Dependencies:** no new Python dependencies.
- **Style:** tabs, double quotes, lines of 110 characters or fewer. Write no comment unless it explains a non-obvious why (`apps/whatsapp/CLAUDE.md`).
- **Commits:** never commit. Each task ends at a review checkpoint and the user commits.
- **Property commands:**
  - Call `@org_command` functions **with keyword arguments only**.
  - Never call `property.revise` with `approved=True` or a `status` change.
- **Never write `User.mobile_no`.**
- **Queue:** `whatsapp_assistant`, timeout 300 s.
- **Timing:**
  - Wait for 3 s of quiet before processing, at most 15 s.
  - The lease lasts 150 s.
  - A turn has a 90 s deadline and at most 5 tool rounds.
  - Each model call times out at `min(45, seconds left)`.
- **Volumes:**
  - History holds 20 messages.
  - At most 12 media per burst and 60 per property, 20 MB per download.
  - Images sent to the model are 768 px or less on the longest side.
- **Codes and links:**
  - Codes have 6 digits and expire after 10 min.
  - 5 wrong tries lock the session for 1 h.
  - At most 3 code emails per hour, per email address and per number.
  - Re-verify after 30 days of silence.
  - Login links are single-use and expire after 15 min.
- **Rates:** per number, 30 agent turns per hour and 1 smart fill per day.
- **Allowance** (`monthly_assistant_messages`): Starter 300, Pro 1,500, Agency 10,000.
- **Meta limits:** at most 3 buttons (titles of 20 characters or fewer), at most 10 list rows (titles of 24 characters or fewer), text of 4,096 characters or fewer.
- **OpenRouter:** requests whose base URL contains `openrouter.ai` add `"provider": {"data_collection": "deny"}`.
- **Language:** every text exists in English and Arabic. Reply in the language of the sender's latest message.
- **Test commands:**
  - aqarpro: `bench --site aqar.local run-tests --app aqarpro --module <module>`
  - whatsapp: `bench --site aqar.local run-tests --app whatsapp --module <module>`
  - If the site says testing is disabled, run once: `bench --site aqar.local set-config allow_tests true`.

## Review Focus
1. **The STT model rejects real voice notes** (`audio/ogg; codecs=opus`). The sender gets the "please type it" text, and the other messages in the batch are still handled. Test: Task 10, `test_transcription_failure_falls_back_to_type_it`.
2. **Meta rejects a reply** (expired token, closed window). The row is marked Failed and retried once. The job finishes and the lease is released. Test: Task 4, `test_send_failure_releases_lease`.
3. **An `org_command` denial in production rolls back the whole transaction.** Tests skip that rollback because of `in_test`, so the agent must commit before every tool call. Test: Task 9, `test_commits_before_each_tool_call`.
4. **The model sends malformed tool arguments** (bad JSON, an unknown room, a string price, extra keys). The tool returns `{ok: false, error}`, the loop goes on, and nothing raises. Test: Task 9, `test_malformed_tool_args_return_error`.
5. **Codes typed with Arabic-Indic digits or spaces, and emails with capitals or spaces,** are normalised. Test: Task 6, `test_code_accepts_arabic_indic_digits`.

---

### Task 1: whatsapp — store captions, locations and reply ids

**Files:**
- Modify: `apps/whatsapp/whatsapp/whatsapp/webhook.py` (`_create_incoming_message`, the content and media block around lines 173-226)
- Modify: `apps/whatsapp/whatsapp/whatsapp/doctype/wa_message/wa_message.json` (add `reply_id`, `latitude`, `longitude`: Data, read_only, next to `media_id`)
- Test: `apps/whatsapp/whatsapp/whatsapp/test_webhook.py`

**Interfaces:**
- Produces, on incoming `WA Message`:
  - `reply_id`: one of `interactive.button_reply.id`, `interactive.list_reply.id` or `button.payload`.
  - `latitude` and `longitude`: strings.
  - `message`: the caption, for image, video and document messages. For locations, `"name, address"` (whichever parts exist).

- [x] **Step 1: Write the failing tests** in `TestWebhookNotifications`, using `_make_account()` and calling `_create_incoming_message(msg, acc)`.
  - `test_image_caption_is_stored`:
    - Input: `{"type": "image", "image": {"id": "m1", "mime_type": "image/jpeg", "caption": "living room"}}`.
    - Asserts: `message == "living room"` and `media_id == "m1"`.
  - `test_location_is_stored`:
    - Input: `{"type": "location", "location": {"latitude": 25.3712, "longitude": 51.5487, "name": "Porto Arabia", "address": "The Pearl"}}`.
    - Asserts: `latitude == "25.3712"`, `longitude == "51.5487"` and `message == "Porto Arabia, The Pearl"`.
  - `test_button_reply_id_is_stored`:
    - Input: `interactive.button_reply = {"id": "n1:agency", "title": "Agency"}`.
    - Asserts: `reply_id == "n1:agency"` and `message == "Agency"`.
  - `test_list_reply_id_is_stored`:
    - Input: `interactive.list_reply = {"id": "n2:ORG-1", "title": "Gulf Homes"}`.
    - Asserts: `reply_id == "n2:ORG-1"`.
- [x] **Step 2: Run them and confirm they fail.**
  - Run: `bench --site aqar.local run-tests --app whatsapp --module whatsapp.whatsapp.test_webhook`
  - Expected: the 4 new tests FAIL because the fields are missing.
- [x] **Step 3: Implement.**
  - Add the three fields to the JSON.
  - In `_create_incoming_message`:
    - Use `msg[msg_type].get("caption")` as the content for image, video and document messages.
    - Add a `location` branch that sets `latitude` and `longitude` with `str(...)`.
    - Read the reply id from `button_reply`, `list_reply` or `button.payload`.
  - Pass the new values into the dict that builds the doc.
- [x] **Step 4: Migrate and rerun.**
  - Run: `bench --site aqar.local migrate`, then the module tests again.
  - Expected: the whole module PASSES.
- [x] **Step 5: Checkpoint.** Stop for review; do not commit.

### Task 2: whatsapp — media download and typing indicator

**Files:**
- Modify: `apps/whatsapp/whatsapp/whatsapp/api/whatsapp.py` (class `WhatsApp`)
- Create: `apps/whatsapp/whatsapp/whatsapp/api/test_whatsapp.py`

**Interfaces:**
- Produces: `WhatsApp.download_media(self, media_id: str) -> tuple[bytes, str]`.
  - It raises `ValueError` when Meta's `file_size`, or the downloaded size, is over 20 MB.
  - It raises `requests.HTTPError` when Meta returns an error.
- Produces: `WhatsApp.mark_as_read(self, message_id: str, typing: bool = False) -> dict`.

- [x] **Step 1: Write the failing tests** (`UnitTestCase`; build the client with a `frappe._dict` of args; patch `requests.request` and `requests.get`).
  - `test_download_media_follows_meta_url`:
    - The first call, GET `…/v26.0/m1`, returns `{"url": "https://lookaside/x", "mime_type": "image/jpeg", "file_size": 3}`.
    - The second GET goes to `https://lookaside/x` with the header `Authorization: Bearer <token>` and returns `b"abc"`.
    - Asserts: the result is `(b"abc", "image/jpeg")`.
  - `test_download_media_rejects_large_files`:
    - Input: `file_size = 21 * 1024 * 1024`.
    - Asserts: `ValueError` is raised and the second GET is never made.
  - `test_mark_as_read_with_typing`: the posted JSON contains `"typing_indicator": {"type": "text"}`.
  - `test_mark_as_read_default_has_no_typing`: the key is absent.
- [x] **Step 2: Run them and confirm they fail.**
  - Run: `bench --site aqar.local run-tests --app whatsapp --module whatsapp.whatsapp.api.test_whatsapp`
  - Expected: FAIL with an AttributeError for `download_media`.
- [x] **Step 3: Implement.**
  - Make the metadata call with `self._request("GET", media_id)`.
  - Fetch the bytes with `requests.get(url, headers={"Authorization": f"Bearer {self.access_token}"}, timeout=30)`, then `raise_for_status()`.
  - Check the size before and after the download.
- [x] **Step 4: Run the tests again.** Expected: PASS.
- [x] **Step 5: Checkpoint.** Stop for review.

### Task 3: aqarpro — monthly assistant allowance

**Files:**
- Modify: `apps/aqarpro/aqarpro/aqar_subscriptions/doctype/aqar_subscription_plan/aqar_subscription_plan.json` (add `monthly_assistant_messages`: Int, default 0)
- Modify: `apps/aqarpro/aqarpro/aqar_subscriptions/doctype/aqar_subscription/aqar_subscription.json` (add `assistant_messages_used`: Int, default 0, read_only)
- Modify: `apps/aqarpro/aqarpro/install.py` (`PLANS` gets `monthly_assistant_messages` of 300, 1500 and 10000; add the key to the copied tuple)
- Create: `apps/aqarpro/aqarpro/patches/v1_0/__init__.py` and `apps/aqarpro/aqarpro/patches/v1_0/set_assistant_allowance.py`
- Modify: `apps/aqarpro/aqarpro/patches.txt` (add `aqarpro.patches.v1_0.set_assistant_allowance` under `[post_model_sync]`)
- Modify: `apps/aqarpro/aqarpro/utils/quotas.py`, `apps/aqarpro/aqarpro/api/billing.py` (`get_entitlements`)
- Test: `apps/aqarpro/aqarpro/tests/test_quotas.py`

**Interfaces:**
- Produces: `check_assistant_allowance(organization: str) -> None`.
  - It raises `AqarCapacityError` when `assistant_messages_used >= limit(plan.monthly_assistant_messages)`.
  - It takes no row lock.
- Produces: `count_assistant_turn(organization: str) -> None`. It calls `lock_subscription` and `roll_period_if_needed`, then adds 1. The caller commits.
- Produces: `get_entitlements(...)["assistant"] == {"used": int, "limit": int | None}`.
- Produces: the patch `execute()`, which sets the seed value only on plans whose `monthly_assistant_messages` is 0 or empty.

- [x] **Step 1: Write the failing tests** (in `TestQuotasAndOrganizations`, using `make_org("starter")`).
  - `test_assistant_allowance_blocks_at_limit`:
    - `assistant_messages_used = 299`: no exception.
    - `= 300`: raises `AqarCapacityError`.
  - `test_count_assistant_turn_increments`: 0 becomes 1.
  - `test_roll_period_resets_assistant_usage`: with `current_period_end = add_days(today(), -1)` and used 50, after `roll_period_if_needed(sub)` the value is 0.
  - `test_patch_sets_allowance_on_existing_plans`:
    - Set starter to 0 and pro to 999, then call `execute()`.
    - Asserts: starter is 300, pro is 999, agency is 10000 (when it was 0).
  - `test_entitlements_include_assistant`: `get_entitlements(organization=org)["assistant"] == {"used": 0, "limit": 300}`.
- [x] **Step 2: Run them and confirm they fail.**
  - Run: `bench --site aqar.local run-tests --app aqarpro --module aqarpro.tests.test_quotas`
  - Expected: FAIL with an ImportError or missing field.
- [x] **Step 3: Implement.**
  - Add the fields.
  - Add the two helpers.
  - Add `"assistant_messages_used": 0` to the dict that `roll_period_if_needed` sets.
  - Add the entitlements key.
  - Write the patch and the install seed.
- [x] **Step 4: Migrate, verify and rerun.**
  - Run: `bench --site aqar.local migrate`.
  - Then: `bench --site aqar.local execute frappe.db.get_value --args "['Aqar Subscription Plan', {'plan_code': 'starter'}, 'monthly_assistant_messages']"`. Expected: `300`.
  - Rerun the module. Expected: PASS.
- [x] **Step 5: Checkpoint.**

### Task 4: aqarpro — session record, intake pipeline and replies

**Files:**
- Create: `apps/aqarpro/aqarpro/aqar_organization/doctype/aqar_whatsapp_session/{__init__.py,aqar_whatsapp_session.json,aqar_whatsapp_session.py}`.
  - Settings: `autoname: field:wa_profile`. Only System Manager has permissions. Module "Aqar Organization".
  - Fields:

    | Field | Type | Notes |
    |---|---|---|
    | `wa_profile` | Link WA Profile | required, unique |
    | `user` | Link User | |
    | `organization` | Link CRM Organization | |
    | `state` | Select | `new`, `org_name`, `org_type`, `email`, `code`, `decide`, `active`; default `new` |
    | `state_data` | JSON | |
    | `open_property` | Link Aqar Property | |
    | `language` | Select | `en`, `ar`; default `en` |
    | `context_start` | Datetime | |
    | `last_message` | Link WA Message | |
    | `processing_until` | Datetime | |
    | `code_hash` | Data | hidden |
    | `code_expires` | Datetime | |
    | `code_attempts` | Int | |
    | `locked_until` | Datetime | |
    | `verified_at` | Datetime | |
    | `last_seen` | Datetime | |
    | `paused` | Check | |

- Modify: `apps/aqarpro/aqarpro/aqar_organization/doctype/aqar_platform_settings/aqar_platform_settings.json`. Add a new section "WhatsApp assistant" with:
  - `assistant_enabled` (Check)
  - `assistant_whatsapp_account` (Link WA Account)
  - `assistant_stt_model` (Data)
  - `assistant_support_contact` (Data)
- Create: `apps/aqarpro/aqarpro/assistant/__init__.py`, `assistant/reply.py`, `assistant/inbound.py`
- Modify: `apps/aqarpro/aqarpro/hooks.py`: `doc_events["WA Message"] = {"after_insert": "aqarpro.assistant.inbound.on_message"}`
- Modify: `sites/common_site_config.json`: `"workers": {"whatsapp_assistant": {"timeout": 300}}`
- Modify: `Procfile`: add `assistant_worker: OBJC_DISABLE_INITIALIZE_FORK_SAFETY=YES NO_PROXY=* bench worker --queue whatsapp_assistant 1>> logs/assistant_worker.log 2>> logs/assistant_worker.error.log`
- Modify: `apps/aqarpro/aqarpro/tests/factory.py`. Add:
  - `make_bot_account() -> str`: creates a WA Account and sets `assistant_enabled = 1` and `assistant_whatsapp_account` in Platform Settings.
  - `incoming(account: str, phone: str, text: str = "", **fields) -> frappe._dict`: creates the profile and an incoming submitted `WA Message`.
- Test: `apps/aqarpro/aqarpro/tests/test_assistant_inbound.py`

**Interfaces:**
- Produces, in `reply.py`:
  - `TEXTS: dict[str, dict[str, str]]`, keyed by `"en"` and `"ar"`.
  - `t(session, key: str, **kw) -> str`.
  - `detect_language(text: str) -> str`: returns `"ar"` when Arabic letters outnumber Latin ones, else `"en"`.
  - `send_text(session, text: str) -> str`: returns the WA Message name.
  - `send_buttons(session, text: str, buttons: list[tuple[str, str]]) -> str`.
    - Each tuple is `(value, title)`, and the id is `f"{nonce}:{value}"`.
    - Each call stores a new 6-character nonce in `state_data["nonce"]`.
    - Titles are truncated to 20 characters.
  - `send_list(session, text: str, button_text: str, rows: list[tuple[str, str]]) -> str`: row titles are truncated to 24 characters, and there are at most 10 rows.
  - `tapped(session, msg) -> str | None`: returns the value when `msg.reply_id` carries the current nonce, otherwise None.
- Produces, in `inbound.py`:
  - `on_message(doc, method=None) -> None`.
  - `process(profile: str) -> None`.
  - `get_session(profile: str) -> Document`.
  - `pending_messages(session) -> list[frappe._dict]`.
  - `simulate(phone: str, text: str | None = None, media_path: str | None = None, reply_id: str | None = None) -> str`. It isn't whitelisted, so it can only be called with `bench execute`.
  - `dispatch(session, batch: list[frappe._dict]) -> None`: imports `aqarpro.assistant.onboarding` when called and runs `handle(session, batch)`. Tests patch `aqarpro.assistant.inbound.dispatch`.
  - Constants `QUIET_SECONDS = 3`, `MAX_WAIT_SECONDS = 15`, `LEASE_SECONDS = 150`.
- Consumes: `aqarpro.assistant.onboarding.handle(session, batch)` (Task 6), through `dispatch`.

- [x] **Step 1: Write the failing tests.**
  - `setUp`: call `make_bot_account()`, patch `aqarpro.assistant.inbound.frappe.enqueue`, `aqarpro.assistant.inbound.dispatch` and `whatsapp.whatsapp.doctype.wa_message.wa_message.WAMessage._send`, and set `QUIET_SECONDS = 0`.
  - `test_hook_enqueues_only_bot_incoming`:
    - An incoming message on the bot account calls enqueue with `queue="whatsapp_assistant"`, `enqueue_after_commit=True` and `profile=<to>`.
    - No call for: an outgoing message, another account, `assistant_enabled = 0`, or an empty `WA Settings.webhook_secret` without `developer_mode`.
  - `test_process_claims_each_message_once`: two incoming messages. The first `process()` calls handle once with both; a second `process()` doesn't call it.
  - `test_lease_held_skips`: with `processing_until = now + 60 s`, `process()` doesn't call handle.
  - `test_message_during_turn_is_processed_after`:
    - The handle side effect inserts a new incoming message on its first call.
    - Asserts: handle is called twice, and the second batch holds only the new message.
  - `test_send_failure_releases_lease`:
    - `_send` raises.
    - Asserts: the reply row's status is Failed, it is retried exactly once, `processing_until` ends up empty, and nothing raises.
  - `test_tapped_returns_value_and_rejects_stale`:
    - Call `send_buttons`; a reply id with the current nonce gives the value.
    - Send another `send_buttons`; the old id now gives None.
  - `test_send_buttons_truncates_titles`: a 30-character title is stored as 20 characters.
  - `test_language_detection`: `"مرحبا"` gives `"ar"`; `"Hi 2 bed"` gives `"en"`.
- [x] **Step 2: Run them and confirm they fail.**
  - Run: `bench --site aqar.local migrate && bench --site aqar.local run-tests --app aqarpro --module aqarpro.tests.test_assistant_inbound`
  - Expected: FAIL with an ImportError.
- [x] **Step 3: Implement.**
  - **Lease:** take it with a single `UPDATE … SET processing_until=%s WHERE name=%s AND (processing_until IS NULL OR processing_until < %s)`, check the affected row count, then commit.
  - **Quiet wait:** `frappe.db.rollback()` before each poll, then `time.sleep(1)`.
  - **Claim:** pending messages ordered by `(creation, name)`, at most 50. Set `last_message` and `last_seen`, then commit.
  - **Before handling:** best-effort mark-as-read with typing on the newest message, through `wa_message._get_whatsapp_client`.
  - **Handling:** wrap `onboarding.handle` in try/except. On error, call `frappe.log_error` and send the generic text.
  - **Release:** clear the lease and commit, then check `pending_messages` again and loop.
  - **Job user:** run the job as `Administrator`.
  - **Sending:**
    1. Build an Outgoing WA Message: `to` is the profile, `whatsapp_account` is the bot account, the reference is the session, and interactive rows are added where needed.
    2. Call `insert(ignore_permissions=True)`.
    3. Call `whatsapp.whatsapp.api.messages._submit(doc, …)`.
    4. If the row's status is Failed, submit one fresh copy.
  - **Hook guards:**
    - `doc.direction == "Incoming"`.
    - The account matches the setting and `assistant_enabled` is on.
    - `WA Settings.webhook_secret` is set, or `frappe.conf.developer_mode`, or `frappe.flags.aqar_assistant_simulate`.
    - Wrap the whole hook body in try/except with `frappe.log_error`.
- [x] **Step 4: Run the tests again.** Expected: PASS.
- [x] **Step 5: Checkpoint.**

### Task 5: aqarpro — one-tap login links

**Files:**
- Modify: `apps/aqarpro/aqarpro/api/session.py`
- Test: `apps/aqarpro/aqarpro/tests/test_login_link.py`

**Interfaces:**
- Produces: `make_login_link(user: str, organization: str | None, path: str) -> str`.
  - It stores `{"user", "organization", "path"}` in the cache under `aqar_wa_login:{key}` for 900 s. The key is `secrets.token_urlsafe(32)`.
  - It returns `f"{public_site_url}/frappe/api/method/aqarpro.api.session.whatsapp_login?key={key}"`.
  - A `path` that doesn't start with `/`, or that starts with `//`, is replaced by `/en/workspace`.
- Produces: `whatsapp_login(key: str) -> None`, declared `@frappe.whitelist(allow_guest=True, methods=["GET"])`. It:
  1. Pops the cache entry.
  2. Calls `frappe.local.login_manager.login_as(user)`.
  3. Sets `custom_default_crm_organization` when the user has an active membership there.
  4. Sets `frappe.local.response["type"] = "redirect"` and `["location"] = path`.
  - A missing or expired key gets `frappe.respond_as_web_page(…, http_status_code=403)`.

- [x] **Step 1: Write the failing tests** (patch `frappe.local.login_manager` with a MagicMock).
  - `test_login_link_signs_in_once`:
    - The first call logs in with `login_as(user)` and redirects to the path.
    - The second call doesn't call `login_as`, and the response status is 403.
  - `test_login_link_sets_default_org`
  - `test_login_link_rejects_absolute_redirect`: a stored path of `https://evil.example` redirects to `/en/workspace`.
  - `test_login_link_url_uses_public_site_url`
- [x] **Step 2: Run them and confirm they fail.** Run: `… --module aqarpro.tests.test_login_link`.
- [x] **Step 3: Implement.**
- [x] **Step 4: Run the tests again.** Expected: PASS.
- [x] **Step 5: Checkpoint.**

### Task 6: aqarpro — onboarding (signup, email codes, commands)

**Files:**
- Create: `apps/aqarpro/aqarpro/assistant/onboarding.py`
- Modify: `apps/aqarpro/aqarpro/assistant/reply.py` (`TEXTS`)
- Test: `apps/aqarpro/aqarpro/tests/test_assistant_onboarding.py`

**Interfaces:**
- Consumes:
  - `reply.*` (Task 4) and `make_login_link` (Task 5).
  - `create_organization_records` and `_create_user` from `api/organizations.py`.
  - `is_platform_admin` (`utils/rbac.py`), `clear_membership_cache` (`utils/tenant.py`), `write_audit` (`utils/command.py`).
- Produces: `handle(session, batch: list[frappe._dict]) -> None`.
  - Paused sessions accept only `start`.
  - Commands come next, then the onboarding states.
  - For an active session the batch goes to `agent_turn(session, batch)`.
- Produces: `agent_turn(session, batch) -> None`: imports `aqarpro.assistant.agent` when called and runs `turn(session, batch)` (Task 9). Tests patch `aqarpro.assistant.onboarding.agent_turn`.
- Produces: `COMMANDS: dict[str, tuple[str, ...]]`, the English and Arabic keywords for `help`, `login`, `new property`, `switch agency`, `unlink`, `stop`, `start` and `cancel`.
- Produces: `send_code(session, email: str) -> bool`. It returns False when the session is locked or the email rate limit is hit. It uses the cache-counter pattern of `api/feeds._rate_limited`.
- Produces: `check_code(session, typed: str) -> bool`.
  - It maps Arabic-Indic digits to ASCII and strips spaces before comparing.
  - It compares `sha256(f"{session.name}|{email}|{code}")` against `code_hash`.
  - Each failure increments `code_attempts`. At 5 failures it sets `locked_until = now + 1 h`.
- Produces: `link(session, user: str, organization: str) -> None`. It:
  - sets `user`, `organization`, `state = "active"`, `verified_at` and `context_start = now`;
  - clears the code fields;
  - calls `clear_membership_cache()`;
  - sends the email "A WhatsApp number was linked to your MaxPro account";
  - writes the audit event `whatsapp-linked`.
- Produces: `country_from_phone(phone: str) -> str`.
- **State flow:**
  - `new`: a greeting gets the welcome text plus the buttons `signup` "Get started", `link` "I have an account" and `buyer` "Looking for a home".
    - Typed text that matches a button title (English or Arabic, any case) counts as a tap.
  - `org_name`: accepts 2 to 160 characters. If the name already exists as a CRM Organization, the bot asks again.
  - `org_type`: buttons `agency`, `broker` and `landlord`.
  - `email`: shows the Terms link `{public_site_url}/en/terms`.
  - `code`: buttons `resend` and `change`.
- **Resolution after a correct code:**
  - Platform admin → refused, back to `new`.
  - Existing user, signup mode → `decide` state with buttons `existing` (use their default organization) and `create` (create the typed agency under the existing user).
  - Existing user, link mode → link to the default organization: `custom_default_crm_organization` if active, otherwise the first active membership.
  - No user, signup mode → `_create_user(email, profile_name or email, frappe.generate_hash(length=32))`, then `create_organization_records(..., country=country_from_phone(phone))`, the audit event `organization-created` with note "via WhatsApp", then `link`. The reply includes `make_login_link(user, org, "/en/workspace")`.
  - No user, link mode → buttons `retry_email` and `create`.
- **Before linking:** media or audio gets the "set up first" text.

- [x] **Step 1: Write the failing tests.**
  - `setUp`: patch `onboarding.agent_turn`, the send functions (capture the texts and buttons), and `onboarding._new_code` to return `"123456"`.
  - `test_greeting_offers_three_choices`: button values `["signup", "link", "buyer"]`, and the text mentions AI.
  - `test_full_signup_creates_agency`:
    - The conversation: hi → tap signup → "Gulf Homes" → tap agency → "Ahmed@GulfHomes.qa " → "123456".
    - Asserts:
      - the CRM Organization "Gulf Homes" exists;
      - the membership has role owner and is Active;
      - the subscription status is Trial;
      - the session is `active` with `user` and `organization` set;
      - the user email is `ahmed@gulfhomes.qa`;
      - `User.mobile_no` is empty;
      - an `organization-created` audit event exists;
      - the last text contains `aqarpro.api.session.whatsapp_login?key=`.
  - `test_country_from_phone`: `+97455…` → QA, `+97150…` → AE, `+96650…` → SA, `+4477…` → QA.
  - `test_taken_agency_name_asks_again`
  - `test_wrong_code_five_times_locks`: five wrong codes set `locked_until` about 1 h ahead; the correct code during the lock is rejected.
  - `test_code_accepts_arabic_indic_digits`: `"١٢٣ ٤٥٦"` is accepted.
  - `test_code_email_rate_limit`: the 4th `send_code` within the hour returns False.
  - `test_existing_account_signup_offers_use_or_create`:
    - Tap `existing` → linked to the existing organization.
    - Tap `create` → a second organization owned by the same user.
  - `test_link_mode_unknown_email_offers_retry_or_create`
  - `test_platform_admin_is_never_linked`: a user with System Manager.
  - `test_buyer_gets_public_site_link`
  - `test_stop_pauses_until_start`: after `stop`, a normal text gets no reply; `start` resumes.
  - `test_unlink_clears_session`: the state becomes `new` and `user` is None.
  - `test_media_before_signup_asks_to_set_up_first`
  - `test_login_command_sends_fresh_link`
  - `test_stale_button_reasks_current_step`
- [x] **Step 2: Run them and confirm they fail.** Run: `… --module aqarpro.tests.test_assistant_onboarding`.
- [x] **Step 3: Implement.**
- [x] **Step 4: Run the tests again** (this module and `test_assistant_inbound`). Expected: PASS.
- [x] **Step 5: Checkpoint.**

### Task 7: aqarpro — gateway: platform provider, tool chat, transcription

**Files:**
- Modify: `apps/aqarpro/aqarpro/ai/gateway.py`
  - Update the module docstring's privacy bullet to: "Assistant chat sends staff WhatsApp messages to the platform provider. OpenRouter requests deny data collection. Prompt bodies are never logged."
- Test: `apps/aqarpro/aqarpro/tests/test_gateway_chat.py`

**Interfaces:**
- Produces: `platform_provider() -> Provider`. This is Aqar Platform Settings only: it never reads an organization's connector. `resolve_provider` uses it for its fallback.
- Produces: `chat(provider: Provider, messages: list[dict], tools: list[dict] | None = None, timeout: float = TIMEOUT) -> tuple[dict, dict]`.
  - It returns `(choices[0].message, usage)`.
  - It sends `tools` and `tool_choice: "auto"` when tools are given, and `"provider": {"data_collection": "deny"}` when `"openrouter.ai" in provider.base_url`.
  - HTTP 429 raises `AqarUnavailableError`.
- Produces: `transcribe(provider: Provider, audio: bytes, mime_type: str, model: str, timeout: float = TIMEOUT) -> str`. It calls `{base_url}/audio/transcriptions` with the request shape in OpenRouter's STT docs (https://openrouter.ai/docs/guides/overview/multimodal/stt) and returns the text.
- Produces: `log_call(organization: str, user: str, kind: str, provider: Provider, usage: dict, status: str, property_name: str | None = None) -> None`. It inserts an `Aqar AI Request Log` with `credits = 0`.

- [x] **Step 1: Write the failing tests** (patch `aqarpro.ai.gateway.requests.post`).
  - `test_platform_provider_ignores_org_connector`
  - `test_chat_sends_tools_and_openrouter_privacy`: the JSON has `tools`, `tool_choice == "auto"` and `provider == {"data_collection": "deny"}`.
  - `test_chat_omits_provider_for_other_hosts`: with base URL `https://api.openai.com/v1`, the request has no `provider` key.
  - `test_chat_429_raises_unavailable`
  - `test_transcribe_returns_text`: the URL ends with `/audio/transcriptions` and the model is sent.
  - `test_log_call_writes_zero_credit_log`
- [x] **Step 2: Run them and confirm they fail.** Run: `… --module aqarpro.tests.test_gateway_chat`.
- [x] **Step 3: Implement.**
- [x] **Step 4: Run the tests again.** Expected: PASS. Also run `aqarpro.tests.test_aqar_property` (AI copy regression). Expected: PASS.
- [x] **Step 5: Checkpoint.**

### Task 8: aqarpro — invites, switching agency, re-verification, smart fill

**Files:**
- Modify: `apps/aqarpro/aqarpro/api/organizations.py` (extract `activate_invite`; `accept_invite` calls it)
- Modify: `apps/aqarpro/aqarpro/assistant/onboarding.py`
- Test: `apps/aqarpro/aqarpro/tests/test_assistant_onboarding.py` (add to it)

**Interfaces:**
- Produces: `activate_invite(member, user: str, full_name: str = "") -> None`. It contains the body of today's `accept_invite`, from `member.user = user` through the default-organization `set_value`.
- Produces: `pending_invites(email: str) -> list[frappe._dict]`: status Invited, `invite_expires` in the future.
- Produces: `needs_reverify(session) -> bool`: `last_seen` older than 30 days.
- Produces: `smart_fill(session, text: str) -> dict`.
  - It returns keys from `{"agency_name", "org_type", "email", "has_account"}`.
  - It calls `gateway._chat_json(gateway.platform_provider(), SYSTEM_SMART_FILL, {"text": text})`.
  - It returns `{}` when the provider is the template provider, the daily limit is used, or on any error.
- **Flow changes:**
  - After a correct code with pending invites: [Join] [Not now] for each invite, one at a time. Join creates the user if needed (random password), then calls `activate_invite` and `link`.
  - `switch agency`: `send_list` of the active memberships. The choice sets the session organization, `custom_default_crm_organization` and `context_start`.
  - At the top of `handle`, when the session is active and `needs_reverify`: send a code and set `state = "code"`, `state_data.mode = "reverify"`.
  - In state `new`, a non-greeting text longer than 25 characters runs `smart_fill`, and every answered step is skipped.

- [x] **Step 1: Write the failing tests.**
  - `test_invite_join_after_code`: on the agency plan, the owner calls `invite_member`. Then: link mode → email → code → tap Join. Asserts: the membership is Active, the user exists, and the session is linked to that organization.
  - `test_expired_invite_is_not_offered`
  - `test_not_now_keeps_invite_pending`
  - `test_accept_invite_web_path_still_works`: `accept_invite(token=…, password="long-password-123")` as Guest makes the membership Active.
  - `test_switch_agency_sets_default_and_context`
  - `test_reverify_after_30_days`: with `last_seen` 31 days ago, the next text sends a code. After the correct code, the session is back to `active` and `verified_at` is updated.
  - `test_smart_fill_skips_answered_steps`: with `_chat_json` mocked to return `{"agency_name": "Gulf Homes", "org_type": "broker"}`, the next prompt asks for the email; `state == "email"`.
  - `test_smart_fill_once_per_day`
- [x] **Step 2: Run them and confirm they fail.**
- [x] **Step 3: Implement.**
- [x] **Step 4: Run the tests again.** Expected: PASS for `test_assistant_onboarding` and `test_quotas` (invite paths).
- [x] **Step 5: Checkpoint.**

### Task 9: aqarpro — agent turn and property tools (text)

**Files:**
- Create: `apps/aqarpro/aqarpro/assistant/agent.py`
- Modify: `apps/aqarpro/aqarpro/api/publishing.py`. Extract `canonical_missing(doc) -> list[str]` (current lines 36-70). `preflight` calls it, then keeps its connector checks.
- Test: `apps/aqarpro/aqarpro/tests/test_assistant_agent.py`

**Interfaces:**
- Consumes:
  - `gateway.platform_provider`, `chat` and `log_call` (Task 7).
  - `check_assistant_allowance` and `count_assistant_turn` (Task 3).
  - `reply.*` (Task 4), `make_login_link` (Task 5).
  - `aqarpro.api.property.create` and `revise`, `aqarpro.api.ai.generate_listing_copy`, and `utils.command.safe_commit`.
- Produces: `turn(session, batch: list[frappe._dict]) -> None`.
- Produces: `TOOLS: list[dict]`. The tools are `save_property`, `list_drafts`, `open_draft`, `write_listing_copy` and `review_link`.
  - The facts schema is the one inlined in the pasted design (`$defs.facts`), without `ownerApproved`.
- Produces: `run_tool(session, name: str, raw_args: str, state: dict) -> dict`. It always returns a dict with `ok`, and never raises.
- Produces: `chat_missing(doc) -> list[str]`. This is `canonical_missing` minus "Human factual and bilingual review" and "Verified permit and advertiser approval". It adds "Permit number" when `moj_permit_number` is empty.
- **Turn order:**
  1. Pre-checks: the user is enabled, the membership is active, the organization isn't suspended, `check_assistant_allowance`, and fewer than 30 turns this hour.
  2. When the provider is the template provider, send the fixed text with a MaxPro link.
  3. Build the messages:
     - the system prompt;
     - the context block: user, role, organization name, `today()`, language, and the open draft's facts, photo count per room and `chat_missing`;
     - the last 20 messages after `context_start`, with Incoming as user and Outgoing as assistant.
  4. Loop: at most 5 rounds and the 90 s deadline. Each `chat` call is followed by `log_call`. For each tool call: `safe_commit()`, `frappe.set_user(session.user)`, `run_tool`, `frappe.set_user("Administrator")`.
  5. Send the final text, then `count_assistant_turn` and commit.
- **Tool rules:**
  - `save_property(facts, new_property=false)`:
    - Creates with `property.create(organization=…, client_id=f"wa-{batch[-1].name}-{n}", facts=…)` when nothing is open, when `new_property` is set, or when the open property is no longer a draft (in that last case the result says to change the old one in MaxPro).
    - Otherwise `property.revise(name=…, expected_revision=…, changes={"facts": …}, action="WhatsApp assistant")`.
    - `n` counts creates within the turn.
  - `open_draft(id)`: the property must be in the session's organization with lifecycle `draft`.
  - `write_listing_copy(tone)`: returns the proposal and does not save it.
  - `review_link()`: returns `make_login_link(user, org, f"/en/workspace/inventory/{id}")`.
  - Errors: `frappe.ValidationError`, `frappe.PermissionError` and `frappe.DoesNotExistError` become `{ok: false, error: str(e)}`. Any other exception is logged and becomes `{ok: false, error: "internal error"}`.

- [x] **Step 1: Write the failing tests.** Script `gateway.chat` with a list of assistant messages; `tool_calls` arguments are JSON strings.
  - `test_turn_creates_then_revises_draft`:
    - Turn 1 calls `save_property({"purpose": "rent", "propertyType": "Apartment", "priceQar": 11500, "rentalFrequency": "month", "district": "The Pearl"})`.
    - Asserts: a draft exists with `client_id == f"wa-{trigger}-1"` and is the session's `open_property`.
    - Turn 2 calls `save_property({"beds": 2})`.
    - Asserts: the same property, now at revision 2 with `bedrooms == 2`.
  - `test_two_drafts_in_one_turn`: two `save_property(new_property=True)` calls in one turn create 2 properties with suffixes `-1` and `-2`.
  - `test_non_draft_property_is_not_edited`
  - `test_open_draft_other_org_refused`
  - `test_allowance_exhausted_sends_fixed_message`: `chat` is not called.
  - `test_successful_turn_counts_one_unit`: two rounds count `+1`.
  - `test_failed_turn_counts_nothing`
  - `test_template_provider_fallback`
  - `test_turn_rate_limit_30_per_hour`
  - `test_suspended_member_gets_explanation_no_tools`
  - `test_malformed_tool_args_return_error`: arguments `"not json"` and `{"facts": {"priceQar": "15k"}}` each give `ok == False`, and the final text is still sent.
  - `test_commits_before_each_tool_call`: spy on `agent.safe_commit` and `property.create`; the commit comes before each tool.
  - `test_deadline_stops_loop`: patch `agent.monotonic` so 91 s pass after round 1; there is no second `chat` call and the reply is sent.
  - `test_history_respects_context_start`
  - `test_write_listing_copy_uses_one_credit`: `ai_credits_used` goes up by 1 and the property is unchanged.
  - `test_chat_missing_drops_web_only_items`
  - `test_canonical_missing_matches_preflight`: for `ready_property`, `preflight` returns the same output as before.
- [x] **Step 2: Run them and confirm they fail.** Run: `… --module aqarpro.tests.test_assistant_agent`.
- [x] **Step 3: Implement.** The system prompt is Mode A of the pasted design, trimmed:
  - facts keys, the ask-what's-missing order, never invent facts;
  - never claim it's live or published;
  - the WhatsApp style rules;
  - no QID, passport or bank data;
  - reply in the user's language.
- [x] **Step 4: Run the tests again.** Expected: PASS. Also `aqarpro.tests.test_aqar_property` and `test_quotas`: PASS (`preflight` refactor).
- [x] **Step 5: Checkpoint.**

### Task 10: aqarpro — photos, PDFs, voice notes and locations

**Files:**
- Create: `apps/aqarpro/aqarpro/assistant/media.py`
- Modify: `apps/aqarpro/aqarpro/assistant/agent.py`
  - Call `media.prepare` before building the messages.
  - Add image parts on the first `chat` call only.
  - Add the tools `attach_photos` and `set_photo_room`.
  - In history: unattached media appear as `[photo pN caption=…]`, attached ones as `[photo attached: Kitchen]`, voice notes as their transcript, locations as `[location lat,lng]`.
- Test: `apps/aqarpro/aqarpro/tests/test_assistant_media.py`

**Interfaces:**
- Consumes: `WhatsApp.download_media` (Task 2), the WA Message `latitude` and `longitude` fields (Task 1), `gateway.transcribe` (Task 7), and `property.attach_media` and `revise`.
- Produces: `prepare(session, batch: list[frappe._dict]) -> list[str]`. It returns notices for the reply, such as the 12-media cap or "send photos instead of video".
  - Images and PDFs, at most 12 per batch, are saved as a private `File` attached to their WA Message, named `wa-{msg.name}{ext}`.
  - The extension comes from `{"image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "application/pdf": ".pdf"}`.
  - Audio is transcribed with `assistant_stt_model`, and `msg.db_set("message", transcript)` stores the result.
  - Links to allowed map hosts add coordinates.
- Produces: `photo_handles(session) -> dict[str, str]`. It maps handles `"p1"…` to File names: the sender's incoming media after `context_start` whose File is still attached to `WA Message`, ordered by creation.
- Produces: `image_part(file_name: str) -> dict`, an OpenAI content part `{"type": "image_url", "image_url": {"url": "data:image/jpeg;base64,…"}}` at 768 px or less.
- Produces: `map_coordinates(text: str) -> tuple[str, str] | None`.
  - It parses `@lat,lng`, `q=lat,lng` and `ll=lat,lng`.
  - It follows short links with `requests.head(allow_redirects=False)` for at most 3 hops, only while the host is in `ALLOWED_MAP_HOSTS = ("google.com", "www.google.com", "maps.google.com", "maps.app.goo.gl", "goo.gl")`.
- **Tool `attach_photos(items: [{handle, room, kind}])`:**
  1. Resolve each handle through `photo_handles`. Unknown handles give `ok: false`.
  2. Create a draft if none is open.
  3. Move the File by setting `attached_to_doctype = "Aqar Property"` and `attached_to_name`.
  4. Call `property.attach_media(name=…, expected_revision=<fresh>, file_url=…, room=…, kind=…, label=caption)` for each item.
- **Tool `set_photo_room(photo_number, room)`:** rebuild the **full** list from `doc.media` as `{id, name, room, kind}` dicts with one room changed, then call `revise(changes={"media": full_list})`.

- [x] **Step 1: Write the failing tests.** Patch `download_media` to return JPEG bytes made with PIL (`Image.new("RGB", (1200, 800))`).
  - `test_photos_attach_by_handle`:
    - Two images arrive, and the scripted turn calls `attach_photos([{"handle": "p1", "room": "Kitchen", "kind": "image"}, {"handle": "p2", "room": "Bedroom", "kind": "image"}])`.
    - Asserts:
      - the property has 2 media rows with those rooms;
      - both Files are attached to the Aqar Property;
      - the first `chat` call has 2 `image_url` parts, each 768 px or less once decoded;
      - the second call has none.
  - `test_handle_from_before_context_start_is_rejected`
  - `test_relabel_keeps_all_photos`: 3 photos, then `set_photo_room(2, "Bathroom")`. Asserts: 3 rows remain, row 2 is Bathroom, and all Files still exist.
  - `test_burst_over_12_media_is_capped`: 13 images lead to 12 downloads, and the notice mentions 12.
  - `test_video_and_sticker_ask_for_photos`
  - `test_pdf_only_as_floor_plan`: `kind = "image"` on a PDF gives `ok == False`; `"floor-plan"` gives `ok == True`.
  - `test_voice_note_transcribed_into_message`
  - `test_transcription_failure_falls_back_to_type_it`: `transcribe` raises. Asserts: the reply contains the type-it text, and the other text in the batch still reaches `chat`.
  - `test_location_pin_reaches_model_as_coordinates`
  - `test_map_coordinates_parses_full_urls`:
    - `https://www.google.com/maps/@25.3712,51.5487,17z` gives `("25.3712", "51.5487")`.
    - `https://maps.google.com/?q=25.37,51.55` gives `("25.37", "51.55")`.
  - `test_map_short_link_follows_allowed_hosts_only`: a redirect to `evil.example` gives None.
- [x] **Step 2: Run them and confirm they fail.** Run: `… --module aqarpro.tests.test_assistant_media`.
- [x] **Step 3: Implement.**
- [x] **Step 4: Run the tests again.** Expected: PASS. Also rerun `test_assistant_agent`: PASS.
- [x] **Step 5: Checkpoint.**

### Task 11: verification and handoff

**Files:**
- Modify: `maxpro/openspec/changes/0024-whatsapp-assistant/tasks.md` (tick the steps that are done)

- [x] **Step 1: Run the full suites.**
  - `bench --site aqar.local run-tests --app aqarpro`
  - `bench --site aqar.local run-tests --app whatsapp`
  - Expected: all PASS. Report any failure as it is.
- [x] **Step 2: Lint.**
  - Run: `python3 -m ruff check apps/aqarpro/aqarpro apps/whatsapp/whatsapp`
  - Then: `python3 -m ruff format --check apps/aqarpro/aqarpro/assistant apps/whatsapp/whatsapp/whatsapp`
  - Expected: clean.
- [ ] **Step 3: Configure locally.**
  - The user enters the OpenRouter key in the desk; never paste it into chat or files.
  - Aqar Platform Settings:
    - `ai_provider = openai-compatible`;
    - `ai_base_url = https://openrouter.ai/api/v1`;
    - `ai_model` = a model that does tools and images, per the OpenRouter `/models` list;
    - `assistant_stt_model`;
    - `assistant_whatsapp_account`;
    - `assistant_enabled`;
    - `assistant_support_contact`.
  - Restart `bench start` so the new worker runs.
- [x] **Step 4: Run a simulated conversation.**
  - Run `bench --site aqar.local set-config developer_mode 1` if it isn't already set.
  - Drive scenarios 1, 2, 4, 5, 11, 12, 17, 18 and 22 with `bench --site aqar.local execute aqarpro.assistant.inbound.simulate --kwargs '{"phone": "+97455550001", "text": "Hi"}'`, passing `reply_id` for taps.
  - Read the codes from Email Queue.
  - Check the outgoing WA Messages, the CRM Organization, Aqar Membership, Aqar Subscription and Aqar Property records, and the revisions.
  - Open one login link through the web app on `http://localhost:3000`. Expected: signed in, on the draft.
- [ ] **Step 5: Real phone (user).**
  - Expose the site, then set the Meta webhook, verify token and `webhook_secret`.
  - Run scenarios 1–7, 11–22 and 25, including an Arabic voice note and a burst of 8 photos.
  - Confirm early that the STT model accepts `audio/ogg; codecs=opus`.
- [x] **Step 6: Hand off.** Summarise the changes, test results and open launch prerequisites. Do not commit.
