# 0036 Portals on public homes

**Why:** the owner wants visitors to see which portals a recently added home was also added to.

**What**
- `list_properties` and `get_property` send `portals: [{id, live}]` for Property Finder, Qatar Living and Bayut / Dubizzle.
- "On <portal>" is shown only after the portal confirmed the home (job `accepted`). "Sent to <portal>" is shown once the portal has collected our feed (job `in-feed`). A home that is waiting, late, refused or withdrawn shows nothing. Meta's catalogue is not a portal.
- Shown on every home card and on the home's own page. "Recently added" has one link per portal, which opens its homes, newest first (`/properties?portal=…`).
- The field is optional in the website, so it also works with an older server. No database change.

**Tasks**
- [x] Server field and test. [x] Badges, portal links, filter, EN and AR.
