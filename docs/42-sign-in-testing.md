# Testing sign-in, onboarding and the assistant

How to try every way into AqarPro on your own computer: website, WhatsApp assistant, owner and agency verification, and AqarPro AI on the website. It follows *User Registration & Onboarding Scenarios* (AQP-UJ-001). Allow about 30 minutes for the full round.

Nothing is sent to real phones or inboxes. Every code is **123456**.

## 1. Start it

Port 3000 usually runs the browser demo, which has no real accounts. Use these two extra servers instead; they can run next to it. Keep `bench start` running too, because it provides Redis and the workers.

**Once**, after pulling the code:

```bash
cd ~/aqarpro && bench --site aqarpro.local migrate
cd ~/aqarpro/maxpro && pnpm install
```

**Get the site ready** (developer mode only):

```bash
cd ~/aqarpro && bench --site aqarpro.local execute aqarpro.sign_in_test.start
```

**Terminal 1, the backend:**

```bash
cd ~/aqarpro && bench --site aqarpro.local serve --port 8010
```

**Terminal 2, the website:**

```bash
cd ~/aqarpro/maxpro/apps/web
export AQARPRO_WEBHOOK_SECRET=$(python3 -c "import json;print(json.load(open('../../../sites/aqarpro.local/site_config.json'))['aqarpro_webhook_secret'])")
pnpm dev:live
```

Open **http://localhost:3001/en/sign-in**. Use `localhost`, not `127.0.0.1`, or you will not stay signed in. You know it is the right server when the code step says "Test mode".

Give test people and companies names that start with **Test**, so the clean-up in section 7 finds them. Use a private window for each new person.

## 2. Website

Use any Qatar mobile that starts with 55 and has 8 digits, for example `5512 0001`, and change the last digits each time.

| # | Do this | You should see | Spec |
|---|---|---|---|
| 1 | Sign in page: enter a new mobile, then 123456. Choose **Find a property**, enter a name, accept the terms, create. | You are signed in after three screens. The two marketing boxes start empty. | REG-03, B6 |
| 2 | **Account** → Sign out. Sign in again with the same mobile. | Only the mobile and the code are asked. You return to your account. | REG-21 |
| 3 | Signed out, open **/en/properties** and tap a heart. Join in the pop-up. | The page never changes, and the heart is filled when the pop-up closes. The home is in your account. | REG-05, B1 |
| 4 | Signed out, open a property and send an enquiry. Then press **Keep it in my account**. | The enquiry needs no account. Your number is already filled in. The enquiry is in your account. | REG-01 |
| 5 | Open **/en/register?as=advertise** and join as **Property owner** with an email. | No company question. You land in the workspace. | REG-07 |
| 6 | The same, as **Agency**. | One extra question, the company name. **Freelancer** and **Developer** are offered too; a developer gets *Projects* in the menu. | REG-10 |
| 6a | The same, as **Freelancer**. | No company question. The menu shows *Freelancer Free*. | Meeting 17.12, point 4 |
| 7 | With the person from test 1: Account → **Have a property to rent or sell?** | The same account gets a workspace. No second registration. | REG-08 |
| 8 | Account → Email → **Add**, then 123456. | Both contacts show *Confirmed*, and both work for signing in. | B4 |
| 9 | Account → **Add password** (10 characters or more). Sign out, then use **Use a password instead**. | You can sign in with mobile or email plus the password. | B3 |
| 10 | Account → Two-step sign-in → **Turn on**. Scan the QR code with an authenticator app. | Eight recovery codes, shown once. The next sign-in asks for the app code. Each recovery code works once. | B10 |
| 11 | Enter a wrong code, for example 000000, five times. | A plain message each time, then you must ask for a new code. | REG-21 |
| 12 | Ask for a new code straight away. | A 60-second countdown. | B4 |
| 13 | Press **العربية** on any step. | The whole page turns right-to-left. Numbers and codes stay left-to-right. | B5 |

## 3. Verification

| # | Do this | You should see | Spec |
|---|---|---|---|
| 14 | As the owner from test 5: Settings → **Verification**. | Two papers: QID and title deed. | REG-07, B8 |
| 15 | As the agency from test 6: the same page. | Three papers (CR, Computer Card, trade license), the company name in Arabic, and the authorised signatory: name and QID number (a QID copy is optional). | REG-10, B8, point 6 |
| 15a | As the freelancer from test 6a: the same page. | QID number and QID copy; a broker licence number is optional. | Point 4 |
| 16 | Fill in either one, upload any photo or PDF, and send. | *Under review by AqarPro*. | B8 |
| 17 | In another private window, sign in with the password of `admin@demo.maxpro.qa` (`MaxPro-Demo-2026!`). Open **/en/workspace/admin**, search the name, press **Inspect**, write a note, then **Ask for more information**. | The owner sees your note and can send again. | REG-20 |
| 18 | Send again, then press **Approve** as the reviewer. | *You are verified*. | REG-20 |
| 18a | The same in the backend: let a company send its papers, then open **http://localhost:8010/desk/aqar-verification** as the reviewer and open the line *Waiting for review*. Press **Approve**, **Ask for more** or **Reject** and write a note. | The company page on the website changes at once. | REG-20 |
| 18b | In the desk, open the company itself and press **Company papers**. | Its newest papers open. | REG-20 |
| 19 | Use the CR number of a verified agency for another agency. | Refused as already registered. | REG-10, B8 |

## 3a. Plans and WhatsApp number

| # | Do this | You should see | Spec |
|---|---|---|---|
| 19a | Signed out, open **/en/pricing** and **/ar/pricing**. Switch to **Yearly**. | Freelancer Free, Advance QAR 199, Premium QAR 399; Agency Advance QAR 699, Premium QAR 1,299, Custom from QAR 2,499; Developer *Price on request*. Yearly shows ten months' price and *2 months free*. | Blueprint v1 |
| 19b | As the reviewer, open **/en/workspace/admin/plans**, change a price, save, wait a minute and reload the pricing page twice. | The new price. Put the old one back. | GEM-16 |
| 19c | As the agency from test 6, open **/en/workspace/billing** and press each plan. | Agency Advance is *Your plan*. Agency Custom offers WhatsApp instead of a switch. Choose **Yearly** and apply Agency Premium: the page then says *Agency Premium*. | GEM-16, point 20 |
| 19c2 | Look at the bottom of the menu, then at the billing page and the dashboard. | The menu shows the plan, this week's AI credits and *Upgrade plan*. Billing shows the shared pool, and the owner sees who used it. The dashboard links to *Invoices & receipts*. | Points 17, 21, 22 |
| 19c3 | Build the website with `NEXT_PUBLIC_PRICING_PAGE=hidden`. | /en/pricing answers *not found* and no menu, footer or home page links to it. | Point 16 |
| 19d | Press a WhatsApp button on the sign-in, pricing or contact page. | A chat with **+974 6616 2278** opens. Until that number is connected on Meta, a person has to answer there. | REG-06 |

## 4. WhatsApp assistant

This talks to the real assistant code without Meta. Each command is one message from the phone number, and the reply is printed.

```bash
cd ~/aqarpro
bench --site aqarpro.local execute aqarpro.assistant.inbound.simulate --kwargs "{'phone':'+97455700777','text':'Hello'}"
```

Buttons are printed with an id in brackets, for example `[30ed88:signup] Get started`. To tap one, pass that id. It is different every time:

```bash
bench --site aqarpro.local execute aqarpro.assistant.inbound.simulate --kwargs "{'phone':'+97455700777','text':'Get started','reply_id':'30ed88:signup'}"
```

| # | Do this | You should see | Spec |
|---|---|---|---|
| 20 | Hello → Get started → Agency → *Test Gulf Homes* → an email → 123456 → **Accept** the terms | The account is ready and you get a sign-in link. **Decline** instead creates nothing. | REG-06, point 3 |
| 21 | Open the link in a private window. | You are in the workspace without typing anything. | REG-06 |
| 22 | Open the same link again in another private window. | *This link has expired*, with two ways to continue. | REG-06 |
| 23 | On the website, sign in with that phone number and 123456. | The same account. | B3 |
| 24 | Send `login` from the same number. | A new link. | REG-21 |
| 24a | Send `login` from a number that has no account yet. | The assistant asks for the email of your account and sends a code to sign you in. | Point 12 |
| 25 | From a new number: Hello → **Looking for a home**. Open the link. | The sign-in page with the number filled in. | REG-06 |
| 26 | From the number in test 20, send `STOP`. Then look at Account → *What we may send you*. | The assistant goes quiet and the WhatsApp switch is off. | B6 |

## 5. AqarPro AI on the website

The round button at the bottom of the workspace and the public pages. The same two servers are enough.

**Without an AI key** the suggested questions work with your real data. The typing box is off and says why.

| # | Do this | You should see |
|---|---|---|
| 27 | Signed out, open **/en/properties**, press **AqarPro AI**, then **Show me the newest homes**. | The newest published homes. Each one opens its page. |
| 28 | In the workspace of test 6, open it and press **What needs me first today?** | Verification is not finished, with a button that goes there. |
| 29 | Press each of the other suggestions, then do the same in Arabic. | Short answers from this agency only. |

**Connect the AI.** From here on, questions and property facts go to the AI service, and each one costs money. Set a credit limit on the key first.

1. Create a key at openrouter.ai, and choose a model there that supports tools and images.
2. Open **http://localhost:8010/app/aqar-platform-settings** and sign in as Administrator.
3. Set AI provider `openai-compatible`, base URL `https://openrouter.ai/api/v1`, then the model name and the key. Save.
4. Reload the website. The typing box is now open.

The same key also runs the WhatsApp assistant and the AI listing text. Keep it only in this form, never in a chat, a file or the code.

| # | Ask | You should see |
|---|---|---|
| 30 | Signed out: *2 bedroom in The Pearl under 12,000 a month* | Matching published homes, or a plain "none found". |
| 31 | In the workspace: *Add a 2 bed apartment in The Pearl, 11,500 a month, 120 sqm* | A new draft with exactly these facts, and a question about what is missing. |
| 32 | Open that draft, then ask: *Write the title and description* | A proposal in English and Arabic. It is saved only after **Use this text**. |
| 33 | *Which enquiries are waiting? Suggest a reply to the first one* | A reply to copy. Nothing is sent. The customer's name and number never go to the AI. |
| 34 | *أضف شقة غرفتين في لوسيل بـ 9000 شهريًا* | The same as 31, in Arabic. |

The AI can be wrong. Check every price and fact before you publish.

## 6. Automatic tests

```bash
# Backend
cd ~/aqarpro && bench --site aqarpro.local run-tests --app aqarpro

# Website, with both servers from section 1 running
cd ~/aqarpro/maxpro/apps/web
MAXPRO_LIVE=1 PLAYWRIGHT_PORT=3001 MAXPRO_ADMIN=admin@demo.maxpro.qa MAXPRO_ADMIN_PASSWORD='MaxPro-Demo-2026!' \
  pnpm exec playwright test live-sign-in live-assistant live-plans launch-gaps homes
```

## 7. Clean up

```bash
cd ~/aqarpro && bench --site aqarpro.local execute aqarpro.sign_in_test.finish
```

This removes people and companies made since `start` whose name begins with "Test", "E2E" or "Simulator", and puts the settings back. Then stop both servers with Ctrl+C.

To remove **everyone** who joined since `start`, whatever the name (for example the people in the illustrated run-through), add `everyone`:

```bash
cd ~/aqarpro && bench --site aqarpro.local execute aqarpro.sign_in_test.finish --kwargs "{'everyone': 1}"
```

## 8. What you cannot test here

| Part | What it needs first |
|---|---|
| Real SMS codes | An SMS gateway in *SMS Settings*. Without one the website asks people to use email. |
| Real emails | A default outgoing *Email Account*. |
| Google and Apple buttons | Google: keys in *Google Settings*; see *Turn on Google* below. Apple: `aqarpro_apple` in the site config. The buttons stay hidden until then. The whole Google flow has been run in a browser against a local stand-in, never against Google or Apple themselves. |
| WhatsApp from a real phone | A Meta number, its webhook secret in *WA Settings*, and the number in *Aqar Platform Settings*. See [41-whatsapp-ai-assistant.md](41-whatsapp-ai-assistant.md). |

### Turn on Google

1. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials), set up the consent screen, then create an **OAuth client ID** of type **Web application**.
2. Under **Authorized redirect URIs** add the website address followed by `/frappe/api/method/aqarpro.api.social.callback`. For this guide: `http://localhost:3001/frappe/api/method/aqarpro.api.social.callback`. It must match *Public site URL* in *Aqar Platform Settings* exactly, port included.
3. In Desk, open **Google Settings**, tick **Enable**, fill in **Client ID** and **Client Secret**, and save. The button appears the next time the sign-in page loads.

While the consent screen is in *Testing*, only the test users listed there can sign in. Do not use Frappe's own *Social Login Key* for this: it signs people in without the terms, consent and two-step checks.

## 8a. Developer projects

Sign in as a member of a **developer** company (choose *Developer* at sign-up), then open *Projects*. The browser test needs that owner's email and leaves its project and enquiry behind, so use a test company:

```bash
cd ~/aqarpro/maxpro/apps/web && MAXPRO_LIVE=1 MAXPRO_DEVELOPER=owner@example.com PLAYWRIGHT_PORT=3001 pnpm test:e2e live-projects --project=chromium
```

## 9. If something looks wrong

| You see | Reason |
|---|---|
| Sign-in shows a list of demo people | You are on port 3000, the browser demo. Open 3001. |
| "The AqarPro server could not be reached" | The backend on 8010 is not running. |
| No "Test mode" line on the code step | Run the `start` command in section 1 again. |
| "Enquiries are not configured" | Set `AQARPRO_WEBHOOK_SECRET` before `pnpm dev:live`. |
| "Too many codes were requested" | That number asked too often. Wait 15 minutes or use another number. |
| "Free questions start once the AI service is connected" | No key is saved. See section 5. |
| "The AI service did not answer" | Wrong key or model name, no credit, or the service is down. Look in *Error Log* for "AqarPro AI model call failed". |
