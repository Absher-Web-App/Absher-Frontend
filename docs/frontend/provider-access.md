# Provider access — Developer 1

Scope: PFE1-01, PFE1-02, and PFE1-03, implemented December 1, 2026. Reviewed against `PROVIDER_FRONTEND_GUIDE.md` and `PROVIDER_FRONTEND_STRUCTURE_TASKS.md` supplied with the task. Their later feature tasks and proposed stack choices do not expand this implementation's scope.

Subsequent PFE1-04–09 work has replaced profile, feed and public-detail placeholders and added mock offer submission. See [Provider profile and feed](provider-profile-feed.md) and [details and offers](provider-details-offers.md) for current behavior; the route table below records the original access-task scope.

## Completed scope

| Task | Implementation |
| --- | --- |
| PFE1-01 — Shared foundation | Reuses the existing gateway transport, environment configuration, `ApiError`, QueryClient, authenticated requests, and session store. `queryKeys.providerAccount(accountId)` supplies the private Provider prefix. Session changes remove both role caches, cancel their in-flight queries, and clear the mutation cache. |
| PFE1-02 — Routes and guard | Shared `RequireRole` guard, retained `RequireClient` wrapper, lazy Provider layout, and eight Provider route placeholders. Guests go to login; wrong-role sessions go to Access Denied. Loading and unavailable session states with retry are handled before protected content renders. |
| PFE1-03 — Authentication | Dedicated provider registration adapter and page reuse the common form and validation. Shared login, refresh, and logout remain the session implementation for both roles. Registration sends only name, email, phone, city, and password. |

## Routes and flow

`/register/provider` uses the common form with name, email, phone, city, password (at least eight characters), and password confirmation. Confirmation is local validation and is not sent to the API. Names, phone numbers, and cities are trimmed; email is trimmed and lowercased. Duplicate submission is disabled while pending. Registration errors use the existing shared feedback, including field errors, duplicate accounts, rate limits, and unavailable service.

Successful registration returns to `/login`; it does not invent an authenticated session. Login routes using the server-returned role. A Provider's default destination is `/provider/posts`, a Client's is `/client`, and Admin has no workspace in this frontend. A valid same-origin deep link under the signed-in role's prefix takes precedence, retaining query parameters and fragments. External destinations and other roles' destinations are rejected.

| Protected route | Placeholder |
| --- | --- |
| `/provider` | Provider dashboard |
| `/provider/posts` | Open posts |
| `/provider/posts/:postId` | Post details |
| `/provider/offers` | My offers |
| `/provider/jobs` | Active jobs |
| `/provider/jobs/:postId` | Active job details |
| `/provider/profile` | My profile |
| `/provider/earnings` | Earnings |

The detail shells read IDs from URL parameters, so they do not depend on navigation state. They make no detail requests and expose no client contact data. The layout has plain navigation and shared logout. Unknown Provider routes remain guarded and show Not Found for an authorized Provider. Production hosting must serve `index.html` for frontend deep links while routing `/v1` to the gateway.

`ProviderPlaceholderPage` is temporary route scaffolding. Replace each route element with its feature page when the corresponding PFE1/PFE2 task is implemented. No dashboard query, feed, offer submission, profile editing, job transition, or earnings implementation is claimed by these three tasks.

## Shared integration conventions

- Use `authenticatedRequest` from `features/auth/session.ts` for private requests, with paths relative to `/v1`, encoded dynamic segments, and query cancellation signals. Use the existing gateway configuration; never address internal services.
- Private Provider query keys should extend `queryKeys.providerAccount(session.user.id)`, followed by the feature and any filters or pagination. This identity is the authenticated account ID; it does not establish a provider-profile ID mapping. Existing public profile keys consumed by Client features are unchanged.
- Access tokens stay in memory. Refresh is single-flight. Eligible reads can replay once after 401; writes are never automatically replayed. A failed logout clears local state and reports that gateway revocation could not be confirmed.
- Guards are navigation controls. The backend must enforce Provider authorization and resource permissions.

## Development preview

Set `VITE_USE_MOCK_API=true` and run `npm run dev`. Start as a guest, visit a Provider deep link, follow Register as a provider, submit fictional valid form values, and log in. The mock simulates one account per tab, storing only its role, never the entered personal data or password. Registration alone does not sign in. The role survives mock login, reload/refresh, and logout followed by login. Registering as a Client changes the simulated account role.

`VITE_MOCK_SESSION=provider` optionally starts a fresh tab as a Provider and provides the default mock login role when no registration role has been stored. As before, development mocks are excluded from production builds.

## Backend handoff

The guide specifies `POST /v1/auth/register/provider`; its adapter follows the existing Client registration shape and accepts a successful response without requiring a response body. There is no client-supplied role. Shared auth still assumes a login/refresh response containing `accessToken` with `sub`, `role`, and future `exp` claims, and a gateway-managed HttpOnly refresh cookie. Confirm these provisional contracts, credentialed CORS/cookie settings, registration DTO names, and the error envelope with the backend before live acceptance.

Later tasks must confirm Provider public-detail access/privacy, pagination/filter keys, provider-profile identity mapping, and amount/currency contracts. The broader guide's offer eligibility, contact gating, lifecycle transitions, and payout rules remain requirements for those later tasks, not functionality implemented here.

## Verification

Run `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build` (use `npm.cmd` on Windows if PowerShell blocks `npm.ps1`).

The original access-task checkpoint passed 63 tests without new dependencies. After the authorized review fixes and PFE1-07–09 on December 1, 2026, all 105 tests pass, as do lint and the production build including TypeScript checking. jsdom was added for mounted interaction tests.

`src/features/auth/providerAuth.test.mjs` exercises the real shared adapters and session store through Vite with simulated gateway responses. It covers registration endpoint/payload allowlisting, normalization, error propagation without automatic retries, server-role login, safe return destinations, single-flight refresh, no write replay, failed refresh, cache cleanup and cancellation, account switching, logout failures, mock role continuity, and actual route rendering for Provider/Client/Admin/guest/loading/unavailable sessions. Registration markup is checked for its required fields and password minimum.

Mounted jsdom tests now exercise actual redirect effects, login return paths, double submits, rate-limit countdowns and logout. Request deadlines, temporary/invalid refresh failures and cache clearing have additional regression coverage. Real-browser and live gateway acceptance remain pending; these checks do not replace them.
