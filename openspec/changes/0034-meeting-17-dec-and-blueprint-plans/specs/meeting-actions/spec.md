# Meeting actions specification

## Plans (GEM-18/19)
Given the live site, the pricing page shows Freelancer Free, Freelancer Advance, Freelancer Premium, Agency Advance, Agency Premium, Agency Custom, Developer Custom and a free card for people looking for a home. Choosing *Yearly* shows ten months' price and "2 months free". A plan with no portal or no AI credits says "Not included". Owners and freelancers can choose only freelancer plans, agencies only agency plans, and nobody can choose a Custom plan themselves.

## Weekly AI credits (GEM-18/21)
Given a company with 10 credits a week, the 11th credit in a week is refused with the Sunday it renews; on Sunday the company has 10 again. Every member sees used and left in the menu; only owners see the credits per member. At 75, 90 and 100 percent the owners get one email each and the menu shows a warning.

## Billing (GEM-18)
Given an owner, choosing a plan with *Yearly* stores the annual cycle; a plan without a yearly price is refused for *Yearly*. The dashboard links to Invoices & receipts.

## Pricing visibility (GEM-19)
Given `NEXT_PUBLIC_PRICING_PAGE=hidden`, `/pricing` answers 404 and no page, menu or sitemap links to it.

## Sign-up and verification (GEM-01)
Given the website or WhatsApp, a person can join as owner, agency, freelancer or property manager. Developers may join on the website too since 0035. A company sends its authorised signatory's name and QID number with its papers; a freelancer sends a QID. Given WhatsApp, no account exists until the person taps *I accept* under the Terms and Privacy links; *login* from an unlinked number signs in an existing account with an email code.

## Invitations (GEM-01)
Given an owner who invites a member, the invitation is emailed and the owner can send the same link on WhatsApp, to a number or by choosing a chat.

## Photos (GEM-02)
Given a property, its cover is the first uploaded photo in the owner's order, whatever room it shows, and never a floor plan. The media page labels it.

## Assistant (GEM-16/21)
Given a property that was withdrawn from every portal, neither assistant calls it live or published. Given a member on the account page, the assistant answers about their company.

## Home page (GEM-17)
Given public homes, the home page shows the most recently listed first under "Recently added", and the search offers "Newest first".
