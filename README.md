# Absher frontend

## FE2-01 and FE2-02 offers demo

Run `npm install` and `npm run dev`, then append `?offers-demo` to the local Vite URL. Use the scenario selector to check a post with offers, a post without offers, or a failed request. The mock delay lets you see loading, and the successful scenario has three pages.

Use **Sort offers** to choose lowest price (`offered_price`), highest rating (`avg_rating`), or most completed jobs (`completed_jobs_count`). Changing the sort returns to page one. The mock sorts the full list before paginating, places unrated providers last when sorting by rating, and uses descending offer ID to break ties.

The offers feature accepts a `PostOffersSource` through `usePostOffers(params, source)`. Use `mockPostOffers` for local development. The intended live source will call the public gateway's `GET /v1/posts/:id/offers` through the shared authenticated API client once available. Confirm pagination parameters, response fields, and the auth transport against Swagger before mapping the response. The frontend contract uses a 1-based page number and a local page-size limit of 50. Use the authenticated app's query provider when wiring the feature into post details and scope or clear the cache when the account changes.

The query passes the optional `sort` key to the data source. The live adapter should map it to the gateway's documented query parameter and confirm supported sort directions in Swagger.

Run `npm run test:offers` to check sorting, pagination, failure, cancellation, and cache privacy.

## FE2-03 provider profiles

Select a provider name in the offers demo or open `/client/providers/provider-1` on the local Vite server. Omar has a sample photo, and `/client/providers/provider-4` shows the missing photo, bio, and rating fallbacks. Use `/client/providers/provider-missing` and `/client/providers/provider-error` to check the not-found and retry states.

`ProviderProfilePage` takes a provider ID and a `ProviderProfileSource`. The demo uses the mock source. For live integration, register `/client/providers/:providerId` in the shared client router and map the Swagger response from `GET /v1/providers/:id` through the shared gateway client. The data layer caches only the public profile.

Run `npm run test:providers` to verify offer-to-profile consistency, missing profiles, request failures, and cache privacy.

## FE2-04 offer actions

Open `/?offers-demo` and use **Decline** on a pending offer to reject it while leaving the post open. Use **Accept** on another pending offer to confirm its amount, assign the post, and see the held payment returned by the mock. The expired scenario shows why actions are unavailable on expired posts. Refresh the page to reset the mock.

`useOfferActions` blocks concurrent submissions for the same post and refreshes the offers plus the supplied post and payment query keys after a decision or request failure. The demo supplies provisional post detail, post list, and payment keys. When wiring the live app, pass the agreed keys and adapt the shared gateway POST method through `createOfferActionSource`. It uses the documented accept and decline paths under `/v1/posts/:id/offers/:offerId`.

## FE2-05 job lifecycle

Open `/?offers-demo` and accept an offer to see the assigned state. Use the mock scenario selector to see a provider on the way, work in progress, or completed and cancelled history. The panel shows only recorded timestamps and renders the forms for actions available in the current state.

Mount the named `JobLifecyclePanel` export in the client post details page and pass a post with its ID, status, expiry flag, offer count, and any available lifecycle timestamps. Run `npm run test:jobs` to check the status and action rules.

## FE2-06 contact privacy

In `/?offers-demo`, accept Omar's offer to reveal the assigned provider's fictional phone number. Try **Complete and rate**, **Cancel and reopen**, or **Sign out of demo** to see it disappear. Yousef has an offer but the mock server omits his phone.

Map the authenticated job response into `JobLifecyclePost` using the assigned provider ID and the contact returned by the server. `jobDetailsOptions` projects the lifecycle fields before caching and removes contact for inactive jobs and mismatched provider IDs. Keep this sensitive query in memory and exclude it from any future persistence configuration. Use `replaceJobDetails` with confirmed lifecycle updates, and clear the authenticated query client at sign-out or account switch. The demo uses mock sign-out while the shared session flow is pending.

## FE2-07 cancel and reopen

Accept an offer in `/?offers-demo` to try the 100% refund preview, or choose **Provider on the way** for the 50/50 preview. Enter a reason and submit. The mock returns the updated post and reports **Settlement pending** until you choose **Confirm mock settlement**.

Use **Assigned job with expired ASAP post** to test closing the post with an empty expiry or reopening it with a future expiry. **Provider starts during cancellation** simulates HTTP 409 and reloads the job as in progress with cancellation locked.

The live adapter posts the reason and optional ISO expiry to `/v1/posts/:id/cancel-and-reopen`. Map the confirmed response to `JobLifecyclePost`, including timing type and expiry, or read the post again after a successful request if the gateway returns no details. Normalize the gateway's HTTP status on errors and use its payment history to confirm settlement.

## FE2-08 complete and rate

Accept an offer in `/?offers-demo`, or choose **Provider on the way** or **Work in progress**. Under **Complete and rate**, select a public rating from 1 to 5 and optionally enter a private note for platform admins. After confirmation the job becomes read-only, the contact disappears, and the demo shows **Settlement pending** until you choose **Confirm mock settlement**.

The gateway adapter uses `POST /v1/posts/:id/complete`. Map the confirmed response to `JobLifecyclePost` or read the post again after the request succeeds. The client submits the note only in the request body. Exclude the sensitive completion mutation from any future persistence configuration. The mock discards the note after accepting the request. The live backend owns admin-only storage, provider rating aggregates, and payment release.

Run `npm run test:reviews` to check rating validation, note privacy, conflict recovery, and the completion flow.

## FE2-09 payment history

Open `/client/payments` on the local Vite server or follow **Payment history** from `/?offers-demo`. The demo starts with an example of each supported status. Accepting an offer adds a held payment to the history. Completing or cancelling a job leaves the payment held with **Settlement pending** until you select **Confirm mock settlement** in the offers demo.

The history and offers screens share the in-memory demo and its query cache while you navigate. A full reload resets the mock. Amounts display as supplied by the source. Dates display when the source provides them.

For live integration, register `/client/payments` in the shared client router and map the confirmed Swagger response for `GET /v1/payments/mine` to `PaymentHistoryEntry`. The demo uses mock data throughout. Run `npm run test:payments` to check the history query and settlement updates.

## React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```
