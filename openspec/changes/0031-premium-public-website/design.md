# Design

## Direction
Keep the tokens in `apps/web/src/styles/tokens.css`, Manrope and IBM Plex Sans Arabic. Forest is used for the hero overlay, one dark section and the footer. Primary green is used for actions. Bright green appears on forest only. Corners 6–10px, thin borders, almost no shadow, sentence-case headings. The one memorable element is the Qatar photo hero with the real product panel over its lower edge.

## Home page order
Photo hero → four links (create, prepare, promote, follow up) → why agencies use it → product story on forest → latest homes (live mode, 3 or more listings) → who it is for → AI example and CRM → plans → closing photo → forest footer.

## Property pages (live mode)
- Filters run in the browser on the listings already loaded, and their state is kept in the URL. The public API returns at most 100 listings; server-side filters are a follow-up when listings approach that.
- Detail: gallery dialog, key facts, amenities, floor plan, maps link, permit, enquiry form, more homes from the same agency.
- "Verified advertisers" becomes "Listings published by agencies on AqarPro", because the public API excludes only suspended and rejected companies.

## Agency pages (live mode)
The directory is grouped from published listings by `organizationId`. The profile uses `get_branding` and `list_properties(organization)`. No backend change. Demo mode keeps its example.

## Photos
Free-licence photos, approved by the owner before they are added. Source, author and licence are recorded beside the files, and CC BY photos get a visible credit.

## States
No listings, no filter results, backend unreachable, no photo, one photo, missing price or beds, long English and Arabic titles, image failure.
