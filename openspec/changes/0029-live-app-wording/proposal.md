# 0029 — The live app reads and behaves like a real app (2026-12-16)

**Why:** the user asked for an end-to-end run with screenshots and wants to see "a real app". The run showed prototype wording in live mode and several real faults.

**Requirements:** REG-08, REG-11, REG-20 (AQP-UJ-001); GEM-02, GEM-03, GEM-08, GEM-09, GEM-13, GEM-14, GEM-17.

**Scope**
- Live mode (`NEXT_PUBLIC_MAXPRO_DATA_MODE=frappe`) uses its own texts, English and Arabic. The browser demo keeps its wording.
- The faults listed in `design.md` are fixed.

**Out of scope:** agents limited to their own records and a read-only role (rest of REG-11), payments, real message sending, portal connections.
