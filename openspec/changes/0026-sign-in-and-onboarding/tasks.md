# 0026 tasks

- [x] Identity, codes, sign-in, account, two-step, Google/Apple (server)
- [x] One sign-in flow, pop-up, account page, enquiry hand-over (web, EN/AR)
- [x] Verification by account type, more-information decision
- [x] WhatsApp sign-up order, consent, links to the website
- [x] Backend tests; `tests/e2e/live-sign-in.spec.ts` on desktop and phone sizes
- [x] Test guide `docs/42-sign-in-testing.md`
- [x] Starter trial stays automatic (D-UJ-05, user, 2026-12-16)
- [ ] Decide: payment provider (D-02)
- [ ] Choose an SMS gateway; set the outgoing Email Account, `public_site_url` and the Meta webhook secret
- [ ] Google and Apple keys, then one real sign-in with each
- [ ] Turn on `aqarpro_require_staff_2fa`; raise `throttle_user_limit` before launch
- [ ] Legal text for Terms and Privacy (pages are still drafts)
- [ ] Arabic copy read by a native editor
- [ ] Other 0025 parts removed by `0d796570` (unverified banner, publish gate notice): restore or drop
