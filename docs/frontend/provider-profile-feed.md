# Provider profile, categories, and feed

Implemented for PFE1-04, PFE1-05, and PFE1-06 on December 1, 2026. Progress and resume notes: [Provider Developer 1 progress](../../PROVIDER_DEVELOPER_1_PROGRESS.md). Subsequent review fixes and PFE1-07–09 are recorded in [details and offers](provider-details-offers.md).

## PFE1-04 — Profile

`/provider/profile` renders the authenticated Provider's own profile when its profile ID is available. The feature displays name, city, photo (with a fallback), average rating, and completed-job count. Only bio is editable. No completed jobs or a null average displays “Not rated yet.” The adapter normalizes explicit numeric strings, validates statistics, checks the returned profile ID, permits only safe photo URLs, and strips all unrequested fields before caching.

The update schema sends only `{ bio: string }` to `PATCH /v1/providers/me`; whitespace is trimmed and an empty string clears the bio. There is no invented bio length limit, photo upload, verification submission, or statistics editor. The existing gateway transport owns authentication and errors. Duplicate submissions are disabled; mutations do not automatically retry. After settlement, the own-profile query and existing public-profile query are invalidated, including after an uncertain failure so a subsequent read can verify the outcome. A late mutation from an old account cannot refill its cleared cache.

The existing public-profile adapter uses `id`, `displayName`, `city`, `photoUrl`, `bio`, `avgRating`, and `completedJobsCount`. The new Provider adapter follows those provisional field names. These differ from the guide's illustrative `fullName`/`avatarUrl` frontend model; the guide explicitly says its examples are not wire DTOs.

**Live integration boundary:** the server does not yet supply a confirmed mapping from account identity to Provider profile identity. `resolveOwnProfileId` in `profile.api.ts` returns an explicit development profile ID in mock mode and `null` in live mode. The live own-profile query stays disabled and the page reports unavailability. Do not equate JWT `sub` with the profile ID or invent a GET `/providers/me` route. Wire this resolver to a confirmed server-provided identity source when available. The GET `/providers/:id` and PATCH adapters are implemented and tested with simulated gateway responses. Confirm that an empty string is the supported bio-clear representation before live acceptance.

## PFE1-05 — Shared categories

The feed uses the existing `useCategories` query and `Category` type. Its cache key remains `queryKeys.categories`, shared with Client/public pages. The category request stays `GET /v1/categories`, with the existing retry and stale-time behavior. Only active categories are exposed in both mock and live modes. Empty, loading, and failed category lists have explicit states and a manual retry.

The development fixture retains the repository's five backend-seeded categories. The guide's reference to seven categories is not treated as authorization to invent additional names. The filter displays gateway-returned names and submits IDs. Category failures do not replace the list with hardcoded options or block city/area/timing/budget filtering.

## PFE1-06 — Open posts

`/provider/posts` now renders a paginated feed with category, city, area, timing, maximum post budget, and page-size controls. Filters and pagination live in URL search parameters; applying filters resets page to 1. Reloads and browser history reconstruct the same filters. Invalid filter URLs show an error and reset action rather than issuing an invalid request.

Local bounds are page 1–1,000,000 and page size 1–100 (default 20). Maximum price must be positive with at most ten whole-number digits and two fractional digits, consistent with the guide's `numeric(12,2)` constraint. Amounts normalize to decimal strings; mock comparisons use integer minor units. No currency is invented.

Each card uses the returned category as its heading and shows description, city/area, maximum price, timing/expiry in explicitly labeled UTC, and offer count. DTO allowlisting drops client identity, exact address, phone, coordinates, contact objects, and admin notes. Cards now link to the guarded public detail page implemented in PFE1-07, with PFE1-08 offer submission available in development mock mode.

Only open, non-expired rows are eligible. The adapter excludes locally expired ASAP posts and honors a returned `isExpired` flag. While the page is open, a timer removes newly expired rows and refetches at the next expiry; timers are cleaned up on unmount or data changes. Focus refetch uses TanStack Query. There is no invented polling/socket service. Mock filtering occurs before pagination. Defensive filtering of a live response preserves the server's total and page metadata rather than guessing a new count; the page may therefore be empty while navigation to other server pages remains available.

### Provisional feed gateway contract

All requests use the existing authenticated gateway transport. No internal-service URLs or additional configuration are introduced.

| Item | Adapter expectation |
| --- | --- |
| Read | `GET /v1/posts` |
| Query | `categoryId`, `city`, `area`, `timingType`, `maxPrice`, `page`, `pageSize`; omit absent filters |
| Timing | `asap` or `scheduled` |
| Max price | Positive normalized decimal string; interpreted by mocks as post maximum price <= selected maximum |
| Sort | Server default only. No confirmed whitelist exists, so arbitrary `sort` URL values are rejected and no sort field is sent |
| Envelope | `{ items, page, pageSize, total }`, following the existing paginated offer convention |
| Public post | `id`, `category: { id, nameEn }`, `description`, `city`, `area`, `maxPrice`, `timingType`, `expiresAt`, `scheduledAt`, `status`, `offersCount`, optional `isExpired` |
| Amount | Numeric or decimal string input; normalized decimal string output |
| Dates | ISO timestamps with timezone offset; nullable timing fields, with the selected timing's date required |

Confirm query casing, envelope, category representation, price semantics, backend pagination bounds, and the sort whitelist against OpenAPI before live acceptance. Live responses are validated and rejected if malformed, duplicated, or inconsistent with the requested page. The endpoint must enforce open/non-expired eligibility and filtering over the full dataset before pagination.

## Caching and privacy

Feed keys extend `queryKeys.providerAccount(accountId)` with `feed` and normalized filters. Own-profile keys extend the same account prefix with `profile` and the profile ID. These keys remain separate from the public profile cache consumed by Client features. Logout and account changes clear Provider caches, cancel in-flight reads, and dispose the development database. The shared public category cache survives logout. Provider feature modules do not import Client-only modules.

## Preview and verification

Use `VITE_USE_MOCK_API=true`, register as a Provider, and log in. Alternatively, start a fresh tab with `VITE_MOCK_SESSION=provider`. Open My profile to edit the bio, then Open posts to filter and paginate. The mock has 28 eligible rows, plus expired/assigned rows that never enter the feed. A city with no matches exercises the empty state. A new session resets mock profile edits; no entered private data is persisted by the Provider fixture database.

Run `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build`. Tests cover pure validation, public-field stripping, numeric/null handling, mock filtering before pagination, expiry boundaries, query identity, endpoint/payload contracts, error propagation, cancellation, account switching, mutation invalidation, shared categories, and rendered profile/feed/loading/empty/invalid-filter states.

Checks use real adapters with simulated gateway responses, server-rendered React components and mounted React/jsdom interactions. They do not establish live backend compatibility or real-browser acceptance.

After the review fixes and PFE1-07–09 on December 1, 2026: all 105 tests passed; lint and production build including TypeScript checking passed. jsdom was added as a development dependency. Bio drafts now follow fresh data and block conflicting edits; categories reject blank/duplicate IDs; query/profile controls respect Retry-After. Shared public-profile validation and expiry scheduling are reused across roles.
