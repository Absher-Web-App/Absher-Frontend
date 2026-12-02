# Client and provider integration contract (provisional)

This document records the frontend's current assumptions while the backend handoff is pending. It is not a claim that the gateway implements these DTOs. The separate `dashboard/openapi.yaml` is a candidate backend specification with known differences; reconcile it with the backend team before enabling live provider detail/bidding or declaring integration complete.

## Demo and navigation

Enable `VITE_USE_MOCK_API=true` in `.env.local` and run `npm run dev`. The development toolbar provides client/provider previews and a confirmed reset. Production builds omit the toolbar and mock modules even if that environment variable is true.

The demo marketplace is memory-only. Requests created as `mock-client`, bids by `mock-provider`, accepted jobs, profile updates and settlements survive role switches and logout within the same page lifetime. Reloading the page or choosing Reset demo data clears them. There is no cross-tab synchronization. Query caches are cleared on account changes. Do not enter real personal information in the demo.

Start as client, create a request, switch to provider, open that request at the top of the feed and bid, then switch to client to accept. Switch back to provider to depart/start, then client to cancel where allowed or complete with a rating. Payments remain held until Confirm mock settlement or Settle queued payments is used. The mock backend uses a 10% example completion fee; this is fixture behavior, not an agreed production fee. The application displays server-returned payouts.

Provider sample posts and edge-case scenario fixtures are separate from client-authored requests. Normal scenarios include the shared requests; error/empty/history scenarios intentionally replace the relevant lists. Reset demo data resets both the shared marketplace and provider fixtures.

`/login?role=client` and `/login?role=provider` preserve navigation intent only. They never assign a role. An authenticated user visiting the other role's login or registration sees a choice to stay or explicitly sign out and continue. Account conversion and multiple roles on one account are not implemented. Protected URLs remain role guarded, and return destinations must be local and belong to the authenticated role.

## Transport and errors

- Use only the configured gateway base ending in `/v1`, with relative endpoint paths in adapters.
- Login/refresh return `accessToken`; UI identity currently comes from JWT `sub`, `role`, and `exp`. Refresh uses a credentialed HttpOnly cookie. Access tokens stay in memory.
- Registration endpoints are role-specific and receive no `role` property. Both currently send JSON `{ name, email, phone, city, password }`. Client phone is normalized to E.164. No identity image is collected. Confirm `name` versus `fullName` before live integration.
- Mutations have no automatic retries. Conflicts and ambiguous outcomes trigger reconciliation before another attempt. Handle validation, unauthorized, forbidden, missing, conflict, rate-limit and recoverable network/server errors distinctly.
- Live reads and mutations are validated/sanitized at feature API/source boundaries. UI components consume the frontend models below rather than raw gateway payloads.

## Current frontend models and endpoint assumptions

| Flow | Endpoint | Current assumption / model |
| --- | --- | --- |
| Categories | GET `/categories` | Array of `{ id, nameAr, nameEn, slug, iconName, isActive }`; display only active returned categories. |
| Register | POST `/auth/register/client` or `/auth/register/provider` | JSON registration above; successful response is ignored and user proceeds to login. |
| Login / session | POST `/auth/login`, `/auth/refresh`, `/auth/logout` | Shared role-aware session; logout may return 204. |
| Create post | POST `/posts` | Current request: `categoryId`, required nonblank `description`, `city`, `area`, `exact_address`, paired nullable coordinates, `max_price`, `timing_type`, `expires_at`, `scheduled_at`. Return string `id`. |
| Client list/detail | GET `/posts/mine`, `/posts/:id` | List is currently a direct array; detail includes owner `clientId`, category, description, location, budget, timing, `status`, `isExpired`, and pending `offersCount`. |
| Client offers | GET `/posts/:id/offers` | Query `page`, `pageSize`, optional `sort` (`offered_price`, `avg_rating`, `completed_jobs_count`). `{ items, page, pageSize, total }`. Each item has provider `id/displayName/photoUrl?`, rating and completed count. |
| Offer decisions | POST `/posts/:id/offers/:offerId/accept` or `/decline` | Empty request; refetch post, offers and payments after confirmed/uncertain outcome. |
| Active client job | GET `/posts/:id` | Lifecycle timestamps in camelCase, `assignedProviderId`, optional `acceptedAmount`, and nested `providerContact: { providerId, phone }`. Contact allowed only for the selected provider in active states. |
| Cancel/reopen | POST `/posts/:id/cancel-and-reopen` | `{ reason, newExpiresAt? }`; then refetch actual resulting state. |
| Complete | POST `/posts/:id/complete` | `{ rating, privateNote? }`; integer 1–5, note only for admins. Never expose the note in provider or public models. |
| Client payments | GET `/payments/mine` | Array of `{ postId, offerId, amount, status, heldAt?, settledAt?, settlementPending? }`. |
| Provider feed | GET `/posts` | `categoryId`, `city`, `area`, `timingType`, `maxPrice`, `page`, `pageSize`; `{ items, page, pageSize, total }`. No private address/pin/phone. |
| Provider offers/jobs | GET `/offers/mine` | `{ items, page, pageSize, total }`; each offer includes its public post plus optional nested `clientContact` only for accepted active jobs. Scan multiple pages for jobs; disclose truncation. |
| Provider transitions | POST `/posts/:id/depart`, `/posts/:id/start` | Assigned → on the way → in progress; provider never completes the client's job. |
| Public profile | GET `/providers/:id` | `{ id, displayName, city, photoUrl, bio, avgRating, completedJobsCount }`. Numeric statistics are normalized; private fields stripped. |
| Own bio | PATCH `/providers/me` | `{ bio }`. Live own-profile identity lookup remains disabled pending agreement. |
| Provider earnings | GET `/payments/earnings` | `{ items, page, pageSize, total, totals: { paidOut, held }, currency? }`; payout records include total, fee, provider payout, client refund and settlement time. |

Authoritative schemas remain in the corresponding `*.types.ts`, `*.schema.ts` and API/source modules. Money inputs enforce numeric(12,2) precision; provider models normalize amounts to decimal strings. Times use ISO 8601 with timezone on the wire. Exact address and coordinates are optional, and coordinates must be supplied as a valid pair.

## State and freshness

Posts: `open`, `assigned`, `on_the_way`, `in_progress`, `completed`, `cancelled`. Expiry is derived from `isExpired`/ASAP time. Legacy provider fixtures additionally tolerate `expired` posts and `withdrawn` offers; these are not confirmed backend states and have no corresponding mutation UI.

Offers: `pending`, `accepted`, `rejected`, `cancelled`. Payments: `held`, `released`, `refunded_full`, `split_50_50`. Pending settlement is explanatory UI state, not a payment enum.

Active client jobs/posts/offers and provider jobs/offers refetch every 15 seconds while mounted and visible, plus on focus. Held client payments refetch every 15 seconds and provider earnings every 10 seconds. Failed queries stop interval retries and expose manual recovery. Contact is hidden while rechecking access and removed from relevant private caches after a failed contact-bearing read. Completion/cancellation responses revoke contact. Private query and mutation caches clear on logout/account change.

## Backend handoff decisions

1. Reconcile naming, envelopes, pagination, sorting and identity with the actual gateway. The dashboard spec uses `fullName`, camelCase create fields, cursor post pagination, `data/limit` offer pagination, `userId/fullName/avatarUrl` profiles, flat `counterpartyPhone`, and different earnings/payment envelopes.
2. Confirm permanent cancellation (`POST /posts/:id/cancel` appears in the dashboard spec), safe provider detail access, offer eligibility and own-profile lookup (`GET /providers/me` appears there). Keep unconfirmed production actions disabled until implemented and tested against that contract.
3. Decide whether provider verification is required; the guides leave this open while the dashboard spec requires verified providers. Do not invent verification requests or bypass a real backend gate.
4. Confirm currency, precision, fee policy, error envelope, cookie/CORS settings, registration success behavior and rating/note limits.
5. Reconcile seven categories in the guides with five in the supplied seed/spec. The UI renders the actual returned list without inventing categories.
6. Confirm account conversion/multiple roles and any notification support separately. A login intent or demo role switch never authorizes production role changes.

Host the main SPA with a history fallback to `index.html` for its browser routes, while routing `/v1` to the gateway and the separate admin app to its own host/path.
