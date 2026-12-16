# WhatsApp assistant (v1)

## Intake — GEM-16
- Only `Incoming` messages to `Aqar Platform Settings.assistant_whatsapp_account` are handled, and only while `assistant_enabled` is set.
- Messages are handled only when `WA Settings.webhook_secret` is set (signed webhooks), or in developer mode.
- The webhook hook only enqueues work on the `whatsapp_assistant` queue. It never raises into Meta's request.

**Bursts:** given a burst of messages from one sender, when the sender has been quiet for 3 seconds (15 seconds at most), then the bot sends exactly one reply covering the whole burst.

**Each message is answered at most once:**
- A second job for the same sender exits while another job holds the sender's lease.
- A message that arrives while a turn is running is processed after that turn ends.

**Opt-out:** `stop` pauses all replies until `start`.

## Onboarding and identity — GEM-01
**Signup:** given a number that isn't linked, when the sender completes these steps, then:
- Steps: agency name → type (Agency / Broker / Landlord) → email → the 6-digit code emailed to them.
- The bot creates one User with an unusable password, plus a CRM Organization, an Aqar Membership with role owner (agency) or the matching role, an Aqar Subscription on the Starter trial, and an Aqar Lead Routing record.
- It writes the `organization-created` audit event and links the session.

**Codes:**
- A code is valid for 10 minutes.
- 5 wrong codes lock the session for 1 hour.
- At most 3 code emails per hour, per email address and per number.
- Codes typed with Arabic-Indic digits or spaces are accepted.

**Existing account or invitation:** an existing account is linked only after its email code. A pending, unexpired invitation is activated only after the code **and** an explicit Join tap.

**Who can't link:** platform-admin users (System Manager, Aqar Platform Admin, Administrator) are never linked.

**Stored data:** linking never writes `User.mobile_no`.

**Re-verification:** a linked sender who has been silent for 30 days must enter a new email code before any tool runs.

**Buttons:** a tap on a button from an earlier step is rejected, and the current step is asked again.

## Property capture — GEM-02/03/04/21
- Tools run as the linked user and go through the existing `@org_command` functions, called with keyword arguments.
  - Membership, role, suspension and revision checks therefore apply unchanged.
  - A denied tool call loses only its own work.
- The assistant creates and revises **draft** properties only.
  - No tool approves, publishes, archives, changes status or edits roles.
  - When the open property is not lifecycle `draft`, every tool refuses.
- **One message, several properties:** if a single message describes two properties, two drafts are created, each with its own `client_id`.
- **Photos:**
  - They resolve only through per-turn handles that point at the sender's own unattached media received after `context_start`.
  - Relabelling a photo keeps every other photo.
- **Listing copy:** `write_listing_copy` uses exactly 1 AI credit and saves nothing until the user accepts.
- **Replies:** the bot never says a property is live, approved or published. Its "done" summary lists what's missing and gives a one-tap review link.

## Login links
- `make_login_link` stores a single-use key for 15 minutes.
- Opening `/frappe/api/method/aqarpro.api.session.whatsapp_login?key=…` signs the user in, sets their default organization, and redirects to the stored path.
- A second use, or an expired key, signs in nobody.

## Limits and cost
**Allowance:**
- Each successful agent turn counts one unit of `Aqar Subscription.assistant_messages_used`.
- The limit is `Aqar Subscription Plan.monthly_assistant_messages`: Starter 300, Pro 1,500, Agency 10,000.
- The counter resets with the billing period.
- When the allowance is used up, the bot sends a fixed message. Commands and login links still work.

**Rate limits:** per number, 30 agent turns per hour, and 1 smart-fill model call per day before signup.

**Model calls:**
- Every agent-turn model call is logged in `Aqar AI Request Log` (kind `whatsapp-assistant`, credits 0, no prompt body).
- OpenRouter requests carry `provider.data_collection = "deny"`.

**Fallbacks:** when the provider is down or set to the template provider, or on any unexpected error, the sender gets a fixed reply. The bot never stays silent.
