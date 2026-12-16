# 0029 design

**Wording.** `src/lib/live-copy.ts` maps each demo text to a live text, or hides it. `modeText` and `copyText` apply it, so components keep one call. Texts with a name or number in them are patterns at the end of the file. Nothing is mapped to a claim the product cannot keep: portals stay "waiting" until they confirm.

**Faults found in the run and fixed**

| Fault | Fix |
|---|---|
| A seeker who started advertising was signed out (REG-08) | `session.keep_signed_in` opens a new session after the account type changes |
| A new company's first enquiry went to nobody (GEM-13) | The founder is the fallback agent until there is a team |
| The invitation asked for no consent and forced a password (REG-11) | Terms and privacy are required and recorded; the password is optional |
| Enquiry and message times were three hours ahead | `serializers.iso` converts site time to UTC |
| A click on a plan card changed the plan | The card previews; "Choose this plan" changes it |
| "Saved" showed although the server refused | The message waits for the server |
| Saving after a photo upload was refused as a conflict | The editor reloads the revision after uploads |
| Property photos showed only their corner; phones showed one photo | Photos are fitted; phones show three |
| Two people saving a password, accepting an invitation or changing a name at the same moment: one got a server error (23 of 48 in a test with eight at once) | These writes run again after a database deadlock (48 of 48) |
| Staff saw 0 seats for other companies | The server sends the count to staff |

**Known risk, not fixed:** `CRM Lead.custom_external_lead_id` is unique across all companies. Two agencies whose portals send the same event id would collide. Fix before the first portal is connected.
