# Absher client frontend — Developer 1 handoff

Reviewed on November 28, 2026. The implementation is in the Absher frontend worktree. Visual design remains pending.

## Task review

| Task | What the frontend provides | Integration status |
|---|---|---|
| FE1-01 Foundation | Vite, React, TypeScript, public environment configuration, and build and lint scripts. | Working locally. |
| FE1-02 Shared infrastructure | Public gateway client, typed errors, React Query provider, cancellation signals, account-scoped query keys, and private cache cleanup. | Gateway requests exercised with simulated responses. |
| FE1-03 Routing | Lazy-loaded public and client routes, client-role guard, access-denied page, and return to the requested client URL after login. | Browser-verified. |
| FE1-04 Authentication | Client registration without a role field, normalized email, login, single-flight refresh, and logout. Access tokens stay in memory. | The proposed HttpOnly refresh-cookie transport and response format need backend confirmation. |
| FE1-05 Categories | Public category query shared by the landing page and create form. The development fixture follows the backend's five seeded categories. | Live list envelope awaits confirmation. |
| FE1-06 Create Post | Category, description, positive maximum price, and a future ASAP expiry or scheduled time. Successful creation opens the returned post ID. | Mock publication works. Live request and response formats await confirmation. |
| FE1-07 Location | Required city and area, optional exact address, paired bounded coordinates, manual entry, and a browser geolocation adapter. | Available in the create form. Final map design is pending. |
| FE1-08 My Posts | Owned list with category, description preview, budget, timing, offer count, expiry, and backend status labels. Open-post cancellation requires confirmation and preserves cancelled history. | Cancellation works in mock mode. The live method and path await backend confirmation. |
| FE1-09 Post Details | Fetches the requested owned post, shows the owner's location, and passes its validated ID and lifecycle status to a panel when supplied. | The actual Developer 2 panel is pending. |

## Current client experience

1. Browse categories on the landing page, register as a client, and log in.
2. Open Create Post, describe the service, choose a category, enter a location and budget, and select the timing.
3. Publish to open the owned post details. Return to My Posts to see its status and offer count.
4. For open posts, zero offers displays **Waiting for Providers**. A positive count displays **Offers Received**. **Expired** takes precedence for an expired open post. Completed and cancelled posts remain visible in history.
5. In development mock mode, keep an open post or confirm its permanent cancellation. Logout clears private cached data. Mock posts live in memory for the current login and reset on logout or page reload.

## Remaining handoffs

- **Backend** — Confirm session transport, create-post DTOs, list pagination/envelope, and the owned-detail response. The frontend currently expects a direct array from `GET /v1/posts/mine` and an object from `GET /v1/posts/:id`. The gateway must enforce ownership. Confirm the permanent open-post cancellation endpoint separately from cancel-and-reopen.
- **Developer 2** — Supply the named `JobLifecyclePanel` export from `src/features/client/jobs/JobLifecyclePanel.tsx`. The frontend handoff supplies `postId` and the backend status. The panel, offers, provider profiles, job actions, reviews, and payments depend on Developer 2's feature implementations.

## Local verification

Set `VITE_USE_MOCK_API=true` in `.env.local` and run `npm run dev` for the development flow. Run `npm test`, `npm run typecheck`, `npm run lint`, and `npm run build` for the repository checks.

### Results of this review

- Type-check, lint, and the production build passed. All 10 unit tests passed for creation, location, status labels, expiry, response validation, and ownership.
- Browser checks covered registration fields, login redirects, session restoration and refresh, role denial, category loading and retry, and logout. Production route checks verified that a guest visiting a protected URL never fetched the protected page chunk.
- A browser using the development mock published a geolocated post, opened the owner's details, returned to My Posts, kept the post on the first cancellation prompt, and confirmed cancellation on the second. Its cancelled status appeared in both list and details. Signing in again after logout could no longer retrieve the previous mock post.
- A production build with simulated gateway responses showed the empty and error states, recovered on retry, displayed offer counts and historical statuses, and refetched when an open post expired. Live-mode cancellation sent no request.
- In an isolated production build, a stand-in Developer 2 panel received the owned post ID and raw `assigned` status. A record belonging to another client showed the generic unavailable screen. The test component stayed outside the project.
