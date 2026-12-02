# Provider public details, offers, and regression handoff

Implemented December 1, 2026 for PFE1-07–09, after fixing the authorized review findings for PFE1-01–06. Requirements are the supplied `PROVIDER_FRONTEND_GUIDE.md` and `PROVIDER_FRONTEND_STRUCTURE_TASKS.md`. This is an unstyled frontend implementation with working development mocks. Production public details and submission await confirmed gateway contracts.

## Review fixes

- Shared gateway requests have a 15-second deadline covering fetch and response-body reads. Caller cancellation remains distinguishable from timeout. A stalled refresh can no longer hold logout indefinitely; each subsequent logout request also has a deadline.
- Temporary refresh failures transition to a recoverable unavailable session; invalid refresh data clears the session. Both clear private caches. Session-revision checks reject late Provider work even after logout/login to the same account.
- HTTP 429 Retry-After seconds and HTTP dates are parsed centrally. Transport prevents requests to the same gateway origin/path until the deadline; auth, profile, query retries and offer UI show cooldown feedback. Invalid/missing headers do not invent a cooldown.
- Registration/login adapters validate inputs. Shared categories reject blank IDs/names and duplicate IDs, retaining active gateway-returned categories only.
- Untouched bio text follows fresh query data. A remote bio change during editing preserves the draft but blocks saving until reset. Public Provider profile validation and expiry scheduling now have shared implementations consumed by both roles.
- Added jsdom as a development dependency and mounted React tests for redirects, login return paths, double submits, cooldowns, URL/history/remounts, bio conflicts and timer cleanup. Existing Client regression tests continue to pass.

## PFE1-07 — public details

`/provider/posts/:postId` reads its ID from the URL and loads an account-scoped detail query. IDs are checked before lookup, response IDs must match, and the DTO is copied through the public post schema before caching. The category is the heading. The body shares `PublicPostSummary` with feed cards and displays description, city/area, maximum price and timing. It includes no client identity/contact details, exact address or coordinates.

Invalid/missing posts, read failures, paused connections, loading, background refresh and expired/closed posts have explicit states. The shared expiry clock updates eligibility while the page is open and cleans up on unmount. Offer eligibility is checked separately.

`postDetails.api.ts` currently supports development mocks only. Its production path fails closed without making a guessed request. The Client-owned detail DTO/endpoint is not assumed to be safe for Providers.

## PFE1-08 — fixed-price submission

The form accepts only a positive fixed price at or below the post maximum. The shared money schema enforces numeric(12,2) precision; comparisons use integer minor units and normalized decimal strings. Blank, null, malformed, zero, negative, excessive precision and above-budget inputs are rejected. No currency is inferred.

Submission requires an open, unexpired post and a nonsuspended Provider. Pending and accepted existing offers block submission. Cancelled offers also block provisionally until rebidding is confirmed; rejected offers may submit again when the post remains eligible. These UI checks complement authoritative mock validation immediately before committing the write. Equivalent backend enforcement is required for live use.

Form and account/post request guards prevent double clicks and overlapping submissions. Mutations never retry automatically. On settlement, detail, eligibility, every account feed variant and every own-offers page are invalidated; counts/status are not optimistically changed. A 403 or 409 displays feedback and reconciles current state. A 429 disables immediate retry. Network/timeout/unknown outcomes require a read-only status check before another attempt. The lost-response scenario proves a committed offer is discovered without resubmitting it.

`offers.types.ts` exports public `ProviderOfferSummary`, `ProviderOffer` and status types for Developer 2. Own-offers query keys should extend `[...queryKeys.providerAccount(accountId), 'offers', ...]` so submission invalidation covers all pages. Eligibility uses a separate account/post key. My Offers, jobs, lifecycle, withdrawals and earnings remain later tasks.

Production `getOfferEligibility` and `submitProviderOffer` are disabled. The backend has not confirmed an eligibility source or submission wire payload/response; frontend model names are not asserted to be wire DTO names.

## PFE1-09 — scenarios and tests

Set `VITE_USE_MOCK_API=true` in `.env.local`; optionally use `VITE_MOCK_SESSION=provider` in a fresh tab, then run `npm run dev`. Open `/provider/posts`, follow a post, and submit a valid price. Mock data is session-local and resets on logout/reload.

The Provider layout's **Development scenarios** selector is included only in development mock mode. Changing scenarios resets profile/posts/offers, cancels reads, and invalidates account queries. Offer scenarios target `/provider/posts/open-post-1`.

| Scenario | Expected check |
| --- | --- |
| Normal / Empty feed | Feed success and empty state |
| Feed failure / Profile failure / Detail failure | Safe failure feedback and recovery after selecting Normal |
| Expired post | First post excluded from feed; direct detail blocks offers |
| Suspended provider / Existing pending offer / Cancelled offer | Submission blocked |
| Rejected offer | Eligible retry permitted |
| Post changes during submit | 409 reconciliation; no replay |
| Suspended during submit | 403 reconciliation; no replay |
| Submission succeeds but response is lost | Status read finds one pending offer; count incremented once |
| Rate limited submission | Cooldown disables immediate resubmission |

Invalid-price cases use the normal form and automated tests. The database rechecks disposed sessions and scenario revision after asynchronous delays, preventing late writes from contaminating new scenarios/accounts.

Run all checks from the repository root (use `npm.cmd` on Windows if PowerShell blocks `npm.ps1`):

```sh
npm test
npm run typecheck
npm run lint
npm run build
```

Focused task checks:

```sh
node --test src/features/provider/feed/postDetails.test.mjs
node --test src/features/provider/offers/offers.test.mjs
node --test src/mocks/provider/scenarios.test.mjs
```

Final full run: **105 tests passed, zero failures or skips**. ESLint and production build (including TypeScript checking) passed. Whitespace checks passed. Checked fixture/scenario markers are absent from production bundles. Tests cover validation, privacy, authentication/session isolation, cache invalidation, mounted route/form behavior, failures, deadlines, expiry and cancellation. These are unit/integration/jsdom checks, not live gateway or real-browser acceptance.

## Integration questions still open

- Own-profile identity mapping and bio-clear semantics; auth/refresh cookie and response contracts.
- Feed envelope, filtering/pagination bounds and sort whitelist (server default is currently used).
- Provider-safe detail route/DTO, suspension/existing-offer read contract, and offer request/response contract.
- Cancelled-offer rebidding and currency presentation.

The frontend work is reviewable now; resolving these requires backend contract evidence before enabling the missing live adapters.
