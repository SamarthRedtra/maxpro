# Design

## Addresses
`/properties/<title>-<id>`, for example `/properties/sea-view-2br-apartment-porto-arabia-AQ-104233871`. The page reads only the id at the end, so every old link, feed link and WhatsApp link keeps working, and a changed title never breaks one. The canonical address is always the readable one.

New listings already get `AQ-` and nine digits. Only `demo.py` still made the long `PRP-` ids; it now makes short ones. Records that exist keep their id, because leads, jobs and feeds point to it.

## Search engines
- `NEXT_PUBLIC_SITE_URL` is read when the site is **built**. Setting it on a running server changes nothing until the next build.
- Live mode without it: pages carry no address at all and stay out of search results. They no longer say `localhost:3000`.
- Listings are open to search engines, sit in the sitemap, and carry `RealEstateListing` data. Only known values are written; a missing price or size is left out.

## Listing page
Photos with a keyboard gallery, key facts with furnishing, amenities, floor plans, a map, permit, share, report, WhatsApp, enquiry form, similar homes.
- **Verified** shows only when AqarPro approved the company's papers.
- **WhatsApp** uses a public number the company enters on its profile page (`settings.publicWhatsapp`). The connected WhatsApp Business account cannot be used: it stores Meta's phone id, not the number. An agent's mobile is never shown. Without a number there is no button. A chat opened this way is not recorded as an enquiry.
- **Report** gives a desk ToDo to every enabled user with the Aqar Platform Admin role (the ToDo's own `role` field shows it to nobody). No email is sent. While it is open, the same reason adds its text to it. The listing number is in its text; it is not linked to the property, so the advertiser's history does not show it. No new doctype.
- **Map** is OpenStreetMap's own embed, pinned on the listing's position: no key, no library, no cost. It loads when the visitor gets near it, and OpenStreetMap then sees their IP address, which the privacy notice says. Publishing to a portal needs a position; a listing without one shows only the Google Maps link to its area. The embed has no service promise and needs WebGL; without it the link still works. Street names are in Arabic in both languages. Google's embed would need a key and a billing account. Searching homes on a map stays planned.
- **Similar:** same purpose, and the same area or the same type with close bedrooms. Never padded with unrelated homes.

## Photos on the live site (gap 2)
The page asks the website for `/files/<name>`, and the website forwards that to `FRAPPE_URL`. Gunicorn serves `/api` but not `/files`; in production nginx serves files. If `FRAPPE_URL` points at gunicorn, listings load and photos return 404. That matches what the review saw but is **not confirmed**. Check: open one photo address on the website, then the same path on `FRAPPE_URL`.

## Demo-only pages
In live mode `/agencies…` leads to the agencies on the home page, `/map` and `/compare` to the search, and `/saved-searches` to the account. The redirects are temporary (307), so the pages can return with real data.

## Channels
`laterChannels` in `lib/gemini-product.ts` hides Bayut/Dubizzle and Google Ads in live mode. A company that already set one up keeps seeing it. The requirement source in this repository includes both, so the list is easy to empty again.

## Roles and country
- People can be invited as owner, manager or agent. Someone who is already a landlord or broker keeps that role.
- The country can only become the launch country (`aqarpro_launch_country`). A company that has another one keeps it. The website lists Qatar only; opening another country needs the server setting and `countryChoices` in `organization-workspace.tsx`.

A server that is busy or down never turns a listing into "not found": only a 404 does. The server sends at most 100 homes in one answer, so later ones are missing from the sitemap and from similar homes until that list gets pages.

## Terms
`onboarding.accept_terms` writes the terms and privacy consents for the signed-in member, with date, policy version and page. Nobody can accept for someone else. People can go on working before they accept; blocking them would be a product decision.

The step is done only when both texts are accepted in today's `POLICY_VERSION` (`utils/consent.py`). **When the lawyers approve the final text, raise that version**, and everyone is asked again. Until then people accept a text that calls itself a draft.

## Waiting for a decision
1. What an agent may see (REG-11), together with the read-only role, because both change the same permission code.
2. The payment provider (REG-19).
3. Projects and units (FR-LST-02): new doctypes.
4. The test portal.
