# Provider Developer 1 progress

Updated December 1, 2026. Current scope: fix the PFE1-01–06 review findings, then implement PFE1-07, PFE1-08, and PFE1-09 in order. The user authorized these fixes. Task requirements come from the two supplied Provider documents; `docs/tasks.md` is absent.

## Current checkpoint

- Review defects fixed: bounded requests, safe refresh failure recovery, private-cache cleanup, Retry-After enforcement and feedback, category ID validation, bio draft synchronization/conflicts, duplicated profile validation and expiry scheduling, and missing interaction coverage.
- PFE1-07: URL-driven public details, public-field allowlisting, loading/error/missing/expired states, shared feed/detail presentation, and tests implemented.
- PFE1-08: validated fixed-price submission, eligibility checks, duplicate/pending guards, 403/409 reconciliation, cooldown feedback, uncertain-outcome status checks, and tests implemented.
- PFE1-09: selectable development scenarios and regression tests implemented, including suspension/conflict during submission and a committed offer whose response is lost.
- Verification: **105 tests passed**, with zero failures/skips. ESLint and production build passed; the build includes TypeScript project checking. `git diff --check` passed. Production output contains none of the checked mock fixture/scenario markers. DOM tests produced no React act warnings in the final run.
- All changes remain uncommitted in the existing workspace, including earlier Provider work. Preserve them.

## Per-task review status

| Task | Status | Evidence / remaining limitation |
| --- | --- | --- |
| PFE1-01 | Meets frontend requirements; live contracts pending | Shared transport, session guards, bounded requests, cache isolation, cancellation and refresh failure tests. Backend cookie/auth contracts still require acceptance. |
| PFE1-02 | Meets requirements | Lazy routes and role guards; mounted redirect, deep-link, history and reload tests. |
| PFE1-03 | Meets frontend requirements; live contracts pending | Registration/login validation, safe return destinations, duplicate prevention, cooldown and logout tests. |
| PFE1-04 | Issues fixed; live identity mapping missing | Bio drafts follow refreshed data and block conflicting edits. Mock/profile adapter tests pass. Live own-profile lookup remains disabled pending an account-to-profile identity source. |
| PFE1-05 | Meets requirements | Reuses shared categories; malformed/blank/duplicate IDs rejected; no invented categories. |
| PFE1-06 | Meets frontend requirements; live contract pending | URL filters, pagination, privacy, expiry timer cleanup and integration tests. Feed query/envelope and sort whitelist still need backend confirmation. |
| PFE1-07 | Meets mock/frontend requirements; live adapter missing | Direct-link details, allowlisted public fields, failure/expiry handling and tests. Production detail reads stay disabled pending a confirmed public contract. |
| PFE1-08 | Meets mock/frontend requirements; live adapter missing | Money/eligibility validation, concurrency guards, error reconciliation and tests. Production eligibility/submission stay disabled pending confirmed backend contracts. |
| PFE1-09 | Meets requirements | Required fixture matrix plus mounted form/route/failure tests, session disposal and uncertain-write checks. |

## Remaining backend handoff

1. Confirm account identity to Provider profile identity mapping; wire `resolveOwnProfileId` without treating JWT `sub` as a profile ID.
2. Confirm profile DTO/clear-bio semantics, feed query/envelope/pagination/filter semantics and allowed sorting. Current feed uses server-default order only.
3. Confirm the Provider-safe public post detail route/DTO, offer eligibility source, submission payload/response and backend enforcement. Live detail and offer adapters intentionally send no requests yet.
4. Confirm cancelled-offer rebidding and currency/amount formatting. Cancelled offers provisionally block another submission; rejected offers may resubmit if otherwise eligible. No currency is invented.
5. Run live gateway acceptance and real-browser checks after those contracts are available. jsdom interaction tests do not establish live API compatibility or visual/browser acceptance.

## Resume and preview

See [Provider details and offers handoff](docs/frontend/provider-details-offers.md) for implementation details, test commands, scenario preview, and shared Developer 2 offer types/cache conventions. Earlier handoffs: [access](docs/frontend/provider-access.md), [profile/feed](docs/frontend/provider-profile-feed.md).

Set `VITE_USE_MOCK_API=true` and optionally `VITE_MOCK_SESSION=provider` in `.env.local`, restart Vite, then visit `/provider/posts`. Open a post to submit an offer. Development scenarios in the Provider layout exercise failure paths; offer scenarios target `open-post-1`. Scenario changes reset fixture data; logout disposes it.

No additional implementation remains in the agreed mock/frontend scope. Backend integration above is outstanding, so this is not a claim that the Provider flow is production-connected.
