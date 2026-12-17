# Design

## Direction
Keep the tokens in `apps/web/src/styles/tokens.css`, Manrope and IBM Plex Sans Arabic. Forest is used for the hero overlay, one dark section and the footer. Primary green is used for actions. Bright green appears on forest only. Corners 6–10px, thin borders, almost no shadow, sentence-case headings. The one memorable element is the Qatar photo hero: with the search bar on the home page, with the real product panel on the agency page.

## Home page order (live mode)
Photo hero with search → numbers → homes on AqarPro now → quick searches → homes by area → homes for sale (homes to rent by price until four are for sale) → agencies and owners on forest → guides → list your property → questions / for agencies → forest footer.

Every number, area, agency and shortcut is counted from the published homes, and one that would show nothing is left out. Where the reference has data we do not hold, the place shows what is true:

| Reference | Here |
|---|---|
| Typical rent and price of an area | Homes to rent and for sale in it |
| Agents with ratings and reply times | Agencies and owners with their number of homes |
| Journal | Existing guides |
| New projects, home value estimate | Left out until the data exists |

Area photos: an approved photo where we have one (West Bay today), otherwise the first photo of a home published there.

## Agency page order (`/for-agencies`, and the demo home page)
Photo hero → four links (create, prepare, promote, follow up) → why agencies use it → product story on forest → who it is for → AI example and CRM → plans → closing photo → forest footer.

## Property pages (live mode)
- Search is a plain GET form to `/properties`. The page filters the listings on the website's server, so the URL holds the whole search and it works before scripts load. The public API returns at most 100 listings; numbers then end in "+" and the results say how many were searched. Filters in the API are a follow-up when listings approach that.
- The API sorts by the last change of a publishing job, which partners can cause, so the page never says "newest". Sorting by first publication is a backend follow-up.
- Yearly rents are compared by the month. Homes without a price never pass a price limit and sort last.
- Detail: gallery dialog, key facts, amenities, floor plan, maps link, permit, enquiry form, more homes from the same agency.
- "Verified advertisers" becomes "Listings published by agencies on AqarPro", because the public API excludes only suspended and rejected companies.

## Agency pages (live mode)
The directory is grouped from published listings by `organizationId`. The profile uses `get_branding` and `list_properties(organization)`. No backend change. Demo mode keeps its example.

## Photos
Free-licence photos, approved by the owner before they are added. Source, author and licence are recorded beside the files, and CC BY photos get a visible credit.

## States
No listings, no filter results, backend unreachable, no photo, one photo, missing price or beds, long English and Arabic titles, image failure.
