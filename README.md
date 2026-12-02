# Absher frontend

The client/provider demo now supports a shared request lifecycle. Enable `VITE_USE_MOCK_API=true` in `.env.local`, run `npm run dev`, and use the development toolbar to preview each role. The toolbar and mock scenario panels are hidden unless `VITE_SHOW_DEV_TOOLS=true` is also set. Create a request as a client, bid as a provider, switch back to accept, then depart/start and complete or cancel. Requests survive role switches until page reload or Reset demo data. Mock controls confirm queued settlements explicitly. Use sample information only.

See [the provisional client/provider API contract](docs/frontend/provisional-api-contract.md) for the current model assumptions, demo behavior and unresolved backend decisions. It supersedes older handoff assumptions where they differ. The dashboard OpenAPI has not yet been confirmed as the live client/provider contract.

Run `npm ci`, then `npm run dev`. Run `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build` to check the project. The Developer 1 task review and outstanding handoffs are in [DEVELOPER_1_PROGRESS.md](DEVELOPER_1_PROGRESS.md).

Provider access tasks PFE1-01, PFE1-02, and PFE1-03 are documented in [Provider access handoff](docs/frontend/provider-access.md). Provider requests reuse `authenticatedRequest`, and private Provider query keys start with `queryKeys.providerAccount(accountId)`; both role caches are cleared on logout or account changes.

PFE1-04–09 provide the unstyled Provider profile/bio editor, shared categories, paginated feed, public post details and fixed-price submission with development scenarios. See [Provider profile and feed](docs/frontend/provider-profile-feed.md), [details and offers handoff](docs/frontend/provider-details-offers.md), and [Provider progress](PROVIDER_DEVELOPER_1_PROGRESS.md). Live own-profile lookup awaits a confirmed identity source; live detail/eligibility/submission adapters remain disabled pending confirmed backend contracts. Dashboard, My Offers, jobs and earnings share the Provider layout and guard.

## Gateway and query conventions

Copy `.env.example` to `.env.local` to configure your local gateway. If `VITE_API_BASE_URL` is blank, requests use same-origin `/v1`. An absolute HTTP(S) gateway origin or URL ending in `/v1` is also accepted. Vite exposes `VITE_*` values in the browser.

Use `gatewayRequest` for public endpoints. For authenticated endpoints, import `authenticatedRequest` from `src/features/auth/session.ts` and call it as `authenticatedRequest<ResponseType>('/posts/mine', { signal })`. Pass paths relative to `/v1`, forward the query signal, and encode dynamic path segments. Use the `json` option for request bodies and `response: 'empty'` when ignoring a success response body. `ApiError.details` distinguishes HTTP failures, network failures, invalid responses and timeouts. Requests default to a 15-second deadline including body reads. HTTP errors carry the status, any JSON body as `unknown`, and the `Retry-After` header when available; valid 429 cooldowns are enforced per gateway origin/path.

Use `queryKeys` from `src/shared/lib/queryKeys.ts`. Include filters, sort, or pagination when they change the result. Private keys start with the client account ID under the `client` prefix. Use the collection prefix to invalidate all filtered variants. Logout and changes in account identity clear private client queries and the mutation cache. Queries retry selected transient failures once. Mutations have automatic retries disabled.

## Authentication and categories

To preview locally, set `VITE_USE_MOCK_API=true` in `.env.local` and restart Vite. Use any valid-looking email and password on the mock login form. The mock never saves the submitted form data. Optionally set `VITE_MOCK_SESSION` to `client`, `provider`, or `admin` to start a new browser tab with that role. The mock category list uses the five categories from the backend seed. Mock code is excluded from production builds.

The published backend auth and category controllers were stubs when this code was written. The adapters use these provisional success contracts, which need confirmation with the backend team before live integration.

| Gateway endpoint | Frontend contract |
|---|---|
| `POST /v1/auth/register/client` | JSON `name`, `email`, E.164 `phone`, `city` and `password`. The UI sends the user to login. |
| `POST /v1/auth/register/provider` | JSON `name`, `email`, `phone`, `city` and `password`. The UI sends the user to shared login. |
| `POST /v1/auth/password/forgot` | JSON `email` and any successful response. The gateway emails a six-digit code. It should succeed for unknown emails, so the response does not reveal which accounts exist. |
| `POST /v1/auth/password/verify` | JSON `email` and `code`. Response contains a short-lived `resetToken`. HTTP 400, 401, or 410 means the code is wrong or expired. |
| `POST /v1/auth/password/reset` | JSON `resetToken` and `password` and any successful response. HTTP 401 or 410 means the token expired. The UI sends the user to login. |
| `POST /v1/auth/login` | JSON `email` and `password`. Response contains `accessToken` with JWT claims `sub`, `role`, and `exp`. |
| `POST /v1/auth/refresh` | Browser sends the refresh cookie. Response contains a new `accessToken` and the server rotates the refresh cookie. |
| `POST /v1/auth/logout` | Browser sends the refresh cookie and also sends the bearer token when available. Server revokes the refresh session and clears its cookie. |
| `GET /v1/categories` | Direct array of category DTOs with `id`, `nameAr`, `nameEn`, `slug`, `iconName`, and `isActive`. The UI displays active categories returned by the gateway. |

Bearer tokens stay in memory. The proposed refresh transport uses an HttpOnly cookie issued by the gateway and credentialed auth requests. Confirm cookie settings and credentialed CORS with the backend if the gateway uses a separate origin. Session restore runs when the app opens. Protected requests share an in-flight refresh in the same tab. A read can replay once after HTTP 401. Writes require an explicit retry. A failed logout clears client state and reports that the gateway could not confirm revocation.

## Routes

Public, auth, client, and provider pages and layouts load on demand. Guests visiting protected routes go to login and return to their requested page if their server-returned role matches it. Otherwise, login opens their own workspace. Signed-in users visiting another role's protected routes go to Access Denied. The gateway remains responsible for authorization.

`/client` forwards to My Posts. Create Post sends the validated form to `POST /v1/posts` and opens the returned string `id`. Its provisional payload follows the client guide, including `categoryId`, `exact_address`, `max_price`, `timing_type`, `expires_at`, and `scheduled_at`. Deploy the SPA with history fallback to `index.html` for frontend routes and route `/v1` requests to the gateway.

### My Posts and post details

The read adapters expect a direct array from `GET /v1/posts/mine` and one post from `GET /v1/posts/:id`. Fields follow the backend's declared `PostResponseDto`. Confirm the response envelopes and any pagination with the backend team. Both adapters validate ownership and retain only the fields consumed by the client. The detail adapter also checks the returned ID and validates private location fields.

Permanent open-post cancellation works with the development mock. Enable the live adapter in `posts.api.ts` once the backend confirms the method and path. The shared demo marketplace stays in memory across preview role switches and logout, independently of private query caches. Page reload or Reset demo data clears the marketplace; logout/account changes still clear private query and mutation caches.

### Developer 2 lifecycle panel

Export a named `JobLifecyclePanel` from `src/features/client/jobs/JobLifecyclePanel.tsx` and type its props with `JobLifecyclePanelProps` from `../posts/PostLifecycleSlot`. Post Details picks up that export on build and passes `postId: string` and `status: PostStatus` after a successful owned-post read. The jobs feature owns lifecycle actions and their queries.
