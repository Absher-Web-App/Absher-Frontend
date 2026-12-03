# Meshwari (مشواري) — Final MVP Blueprint, Diagrams & NestJS Architecture

> [!NOTE]
> **Project Context:** Based on [الفكرة 9.pdf](file:///c:/devlab/mylab/project-absher/%D8%A7%D9%84%D9%81%D9%83%D8%B1%D8%A9%209.pdf), designed as a **Job-Post & Offers (Bidding)** responsive website for an **8-person team (2 UI/UX, 3 Frontend, 3 Backend)** in a **12-day bootcamp**.
>
> **Backend Alignment:** Aligned with [nestjs-universe/SKILL.md](file:///c:/devlab/mylab/project-absher/nestjs-universe/SKILL.md) (**NestJS Modular Monolith · TypeORM · PostgreSQL · Day-1 Swagger `/docs` · `/v1` API prefix**). Core backend rules & schema are **LOCKED**; remaining product/UX choices stay cleanly separated in **Section 6** for the **UI/UX team**.

---

## 1. Core Product Model & Locked Rules

### How the Platform Works (MVP Scope)
1. **Client Creates a Service Post:** Picks a **Service Category** first (Car Wash, Shopping/Pharmacy, Delivery, Pickup, Queue Waiting), writes a **`description`** (no custom title — the selected Service Category is the post heading), sets a **Maximum Total Price**, and picks either **ASAP (with a client-chosen expiry date/time `expires_at`)** or a **Specific Date & Time (`scheduled_at`)**.
2. **Providers Browse & Submit Offers:** Providers browse open posts like a feed and submit a **fixed-price offer** (`offered_price <= max_price`).
3. **Client Compares & Selects a Provider:** Client compares incoming offers by **offered price**, **star rating**, and **provider details** (including **total completed jobs**), then chooses one offer.
4. **Accept Offer, Payment Hold & Two-Way Phone Reveal:** When the client accepts an offer, the offer amount is immediately **placed on hold (simulated platform escrow in `PAYMENTS`)** and **both the Client and the chosen Provider unlock each other's phone number** while the job is active (`assigned`, `on_the_way`, or `in_progress`).
5. **Two-Tier Cancellation Rules (With Mandatory Reason):**
   - **While `assigned` (provider has NOT left yet):** Client cancels & re-opens with a mandatory reason -> **100% refund** of held money, phones re-hide, post re-opens.
   - **While `on_the_way` (provider already left their place):** Client can still cancel & re-open with a mandatory reason -> **50% payout to Provider / 50% refund to Client** from the held funds, phones re-hide, post re-opens (a future offer creates a fresh payment hold).
   - **While `in_progress` (work already started):** Cancellation is **locked (`409 Conflict`)**; disputes go via Admin-only notes.
6. **Completion, Payment Release, Public Rating & Admin-Only Notes:** Once the job is done, the held payment is **released** to the provider (minus optional platform fee), the client submits a **public 1–5 star rating** (updating `avg_rating` & `completed_jobs_count`), and can add **private notes visible ONLY to the Admin**. Admins can **suspend** problematic providers.

> [!IMPORTANT]
> **Officially Post-MVP & Deferred Infrastructure (12-Day MVP Boundary):**
> - **Dropped to Post-MVP:** Hourly pricing calculations, in-app real-time chat, live GPS map tracking, monthly hour packages, favorites list, and mandatory proof-of-work photo uploads.
> - **Excluded Infrastructure (per `nestjs-universe` Action Policy):** Stay a clean **modular monolith** with synchronous PostgreSQL queries — NO Kafka, NO gRPC/microservices, NO `@nestjs/cqrs`, NO Socket.IO WebSockets, and NO Redis/BullMQ until a real constraint demands it.

---

## 2. User Roles (Personas)

| Role | Who They Are | Core Goal on the Website |
| :--- | :--- | :--- |
| **Guest (Visitor)** | Unregistered web visitor | View service categories, understand how posting & offers work, and register via the Client or Provider signup flow. |
| **Client (Requester)** | Busy employee, parent, senior, or expat | Post a service request (category, max price, ASAP/date), compare offers, unlock contact with chosen provider (or cancel & re-open with a reason), and submit public rating + Admin-only notes. |
| **Provider (Worker)** | Student or part-time worker | Browse open posts, submit price offers (`<= max_price`), unlock client phone upon acceptance, complete jobs, and build rating & completed-jobs count. |
| **Admin** | Platform moderator | Review **private client notes** and **cancellation reasons**, **suspend** bad providers (never self), and manage service categories. |

---

## 3. Prioritized User Stories & Acceptance Criteria

- **`P0 (MVP Must-Have)`** — Core end-to-end flow required for 12-day demo
- **`P1 (Should-Have)`** — Important polish / pending UI/UX confirmation

---

### Epic 1: Accounts, Fail-Closed Auth & Provider Profiles

| ID | Priority | User Story | Acceptance Criteria |
| :--- | :---: | :--- | :--- |
| **US-01** | `P0` | **As a Guest**, I want to view the landing page showing service categories (*Car Wash, Shopping/Pharmacy, Delivery, Pickup, Queue Waiting*) and how posting/bidding works so I can sign up quickly. | - Public endpoints opted out explicitly via `@Public()`.<br>- `GET /v1/categories` returns active service categories from `CategoriesModule`. |
| **US-02** | `P0` | **As a Guest**, I want to register and log in as a **Client** or **Provider** with my name, email, phone number, city, and password (`>= 8` chars) and safely refresh/log out of my session. | - **No client-supplied `role`:** Separate `@Public()` routes `POST /v1/auth/register/client` and `POST /v1/auth/register/provider` omit `role` from `RegisterDto` (strict `ValidationPipe` rejects unknown fields) and assign role server-side. Provider registration creates `USERS` + `PROVIDER_PROFILES` in one `dataSource.transaction(manager)`.<br>- **Auth hygiene:** `bcrypt` (cost >= 10), identical `401 Invalid email or password` on login failure, `15m` JWT access token, CSPRNG opaque refresh token stored as `SHA-256` hash + **`refresh_token_expires_at`** on `USERS`, rotated on `/v1/auth/refresh`, and cleared with `204` on `/v1/auth/logout`.<br>- Explicit Response DTOs strip `password_hash`, `refresh_token_hash`, and `phone` everywhere public. |
| **US-03** | `P0` | **As a Provider**, I want a profile showing my bio, photo, city, **average star rating**, and **how many jobs I have completed** so clients can evaluate my offers. | - `GET /v1/providers/:id` returns public profile DTO (no phone, no admin notes); `PATCH /v1/providers/me` updates bio.<br>- `avg_rating` and `completed_jobs_count` are system-calculated and read-only.<br>- Suspended providers (`is_suspended = true`) are blocked from submitting new offers. |

---

### Epic 2: Creating & Browsing Job Posts

| ID | Priority | User Story | Acceptance Criteria |
| :--- | :---: | :--- | :--- |
| **US-04** | `P0` | **As a Client**, I want to create a **Service Post** by choosing a service category first, writing a **description** (no custom title), dropping a **map pin** (plus city/area), setting a **maximum total price**, and choosing **ASAP (with an expiry date/time)** or a **specific date & time**. | - `POST /v1/posts` derives actor strictly from JWT `req.user.sub` (never body `clientId`).<br>- **No custom `title` field:** only `categoryId` + required `description` (UI displays the Service Category as the post card header).<br>- Accepts `city`, `area`, optional `exact_address`, and **map pin (`latitude`, `longitude`)** dropped via free Leaflet/OpenStreetMap (both provided together or both null; validated `[-90,90]` / `[-180,180]`).<br>- `max_price` validated `> 0` (`numeric(12,2)`).<br>- `timing_type` is `asap` (requires future **`expires_at` `timestamptz`**, `scheduled_at` must be `null`) or `scheduled` (requires future `scheduled_at` `timestamptz`, `expires_at` is `null`).<br>- Publishes with status `open`. |
| **US-05** | `P0` | **As a Provider**, I want to browse **Open Service Posts** like a feed and filter them by service category, city/area, timing (`ASAP` vs `Scheduled`), and max price. | - `GET /v1/posts` uses a validated `FilterPostsDto` with **bounded `limit`**, pagination + `id DESC` tie-breaker, and a strict `sort` whitelist.<br>- Automatically hides expired ASAP posts (`WHERE status = 'open' AND (expires_at IS NULL OR expires_at > NOW())`) — zero background queue required.<br>- Returns public post DTOs (category + description + city/area + `expires_at` countdown if ASAP; client `phone`, `exact_address`, `latitude`, and `longitude` strictly omitted). |
| **US-06** | `P0` | **As a Client**, I want a **"My Posts"** dashboard to track all my posts (`Open`, `Assigned`, `On the Way`, `In Progress`, `Completed`, `Cancelled`, `Expired`) and permanently cancel an `Open` post I no longer need. | - `GET /v1/posts/mine` declared **above** `GET /v1/posts/:id` in `PostsController`.<br>- Ownership enforced server-side with **anti-oracle uniform `404`** for missing or unowned posts.<br>- Permanently cancelling an `open` post runs in a transaction: sets post to `cancelled` (`cancelled_at = NOW()`) and rejects all `pending` offers. |

---

### Epic 3: Bidding, Offer Selection & Two-Way Phone Unlock

| ID | Priority | User Story | Acceptance Criteria |
| :--- | :---: | :--- | :--- |
| **US-07** | `P0` | **As a Provider**, I want to submit a **Price Offer** on an open post so the client can choose me for the job. | - **Locked Rule:** `POST /v1/posts/:id/offers` rejects offers where `offered_price <= 0` or **`offered_price > post.max_price`**.<br>- Actor derived from `req.user.sub`; suspended providers rejected (`403`).<br>- Only allowed while post status is `open` **and** `(expires_at IS NULL OR expires_at > NOW())` (if expired, lazily sets `status = 'expired'` and returns `409 Conflict`).<br>- DB partial unique index enforces 1 active offer per provider per post; concurrent duplicates trigger PG `23505` -> global `HttpErrorFilter` returns `409 Conflict`. |
| **US-08** | `P0` | **As a Client**, I want to see all offers on my post—comparing **offered price**, **provider rating**, and **completed jobs count**—and click any provider to inspect their full profile details. | - `GET /v1/posts/:id/offers` uses a bounded Query DTO with strict sort whitelist (`offered_price`, `avg_rating`, `completed_jobs_count`) + `id` tie-breaker.<br>- Batched/joined query (zero N+1 loops); returns explicit Response DTOs (NO phone number yet, NO private admin notes). |
| **US-09** | `P0` | **As a Client**, I want to choose one offer, **place the offer amount on hold**, and unlock each other's phone number with the chosen Provider. | - **Atomic `dataSource.transaction(manager => ...)` in `OffersService`:** Verifies post ownership, `status = open`, and not expired; marks chosen offer `accepted` (guarded by `uq_one_accepted_offer_per_post`), marks competing pending offers `rejected`, inserts a **`PAYMENTS` row (`status = 'held'`, `total_amount = offer.offered_price`)** (simulated escrow hold for MVP), and calls `postsService.assign(manager, postId, providerId)` (stamps `assigned_at`).<br>- **Two-Way Phone Reveal:** Response DTOs include counterpart `phone` ONLY when `post.status IN ('assigned', 'on_the_way', 'in_progress')` and `req.user.sub` is `client_id` or `assigned_provider_id`. |
| **US-10** | `P0` | **As a Provider**, I want a **"My Offers & Active Jobs"** view so I can see my offer statuses, view the Client's phone number and **exact map pin** on active jobs, and update my job status when I **leave my place (`on_the_way`)** and **start working (`in_progress`)**. | - `GET /v1/offers/mine` returns bounded paginated offers filtered by `req.user.sub`; client `phone`, `exact_address`, `latitude`, and `longitude` (plus 1-click Google Maps navigation link on FE) included ONLY when `offer.status === 'accepted'` and `post.status IN ('assigned', 'on_the_way', 'in_progress')`.<br>- **`POST /v1/posts/:id/depart` (assigned provider only):** Transitions `assigned -> on_the_way`, stamps `departed_at`, and activates the **50% cancellation payout protection**.<br>- **`POST /v1/posts/:id/start` (assigned provider only):** Transitions `on_the_way -> in_progress`, stamps `started_at`, and **locks client cancellation**. |

---

### Epic 4: Two-Tier Cancellation & Hold Settlement, Completion, Public Rating & Admin-Only Notes

| ID | Priority | User Story | Acceptance Criteria |
| :--- | :---: | :--- | :--- |
| **US-11** | `P0` | **As a Client**, if I cancel after selecting a provider, I want to enter a **required reason** and have the held money automatically settled (**100% refund** before departure, or **50% to provider / 50% refund** if already on the way) while my post re-opens. | - **Locked Two-Tier Rule on `POST /v1/posts/:id/cancel-and-reopen`:**<br>&nbsp;&nbsp;• If `status === 'assigned'` (not departed yet): settles `PAYMENTS` as **`refunded_full`** (`client_refund_amount = total_amount`, `provider_payout_amount = 0`).<br>&nbsp;&nbsp;• If `status === 'on_the_way'` (provider left place): settles `PAYMENTS` as **`split_50_50`** using exact minor-unit math (`providerCents = Math.round(totalCents / 2)`, `clientRefundCents = totalCents - providerCents`).<br>&nbsp;&nbsp;• If `status === 'in_progress'`: **strictly rejected (`409 Conflict`)**.<br>- Requires non-empty `reason`; auto-accepted immediately.<br>- **ASAP expiry edge case:** If `timing_type === 'asap'` and `expires_at <= NOW()`, `CancelReopenDto` accepts an optional future `newExpiresAt` to re-open (otherwise post moves to `expired`).<br>- **Atomic Transaction (`manager` propagated):** Inserts audit row in `POST_CANCELLATIONS` (recording `post_status_at_cancel`), settles `PAYMENTS`, marks accepted offer `cancelled`, and calls `postsService.reopen(manager, postId)` (resets `status = 'open'`, `assigned_provider_id = null`, `assigned_at = null`, `departed_at = null`).<br>- Both phone numbers are immediately **re-hidden** by Response DTO mappers. |
| **US-12** | `P0` | **As a Client**, once the job is done, I want to mark the post as **Completed**, release the held payment to the provider, submit a **1–5 star public rating**, and optionally write **private notes visible ONLY to the Admin**. | - Allowed from `assigned`, `on_the_way`, or `in_progress` (forgiving if provider forgot to tap `in_progress`).<br>- **Atomic Transaction (`manager` propagated) in `ReviewsService`:** Calls `postsService.complete(manager, postId)` (`status = 'completed'`, `completed_at = NOW()`), calls `offersService.releasePayment(manager, postId)` (`PAYMENTS.status = 'released'`, `provider_payout_amount = total_amount - platform_fee_amount`, `settled_at = NOW()`), inserts row into `REVIEWS` (unique on `post_id`, PG `23505` -> `409`), calls `providersService.recomputeStats(manager, providerId)`, and inserts into isolated `ADMIN_NOTES` if `privateNote` is provided.<br>- Phone numbers are re-hidden once `completed`. |

---

### Epic 5: Admin Moderation & Private Notes Console

| ID | Priority | User Story | Acceptance Criteria |
| :--- | :---: | :--- | :--- |
| **US-13** | `P0` | **As an Admin**, I want to view all **private client notes** and **post-assignment cancellation reasons**, mark them as reviewed, and **suspend** problematic providers so they cannot submit new offers. | - Protected by global `APP_GUARD` + `@Roles('admin')`.<br>- `GET /v1/admin/moderation` returns paginated `ADMIN_NOTES` and `POST_CANCELLATIONS` with context.<br>- `PATCH /v1/admin/users/:id/suspend` toggles `is_suspended`, **blocks admin self-suspension (`403 Forbidden`)**, and clears the suspended user's `refresh_token_hash` & `refresh_token_expires_at`. |
| **US-14** | `P1` | **As an Admin**, I want to manage **Service Categories** (create, edit, enable/disable) so the platform supports the right errands. | - `@Roles('admin')` `POST/PATCH /v1/categories`; unique slug `23505` -> `409 Conflict`. |

---

## 4. Essential System & UI/UX Diagrams

### 4.1 Use Case Diagram (Actors & Core Capabilities)

```mermaid
flowchart LR
    Guest["Guest Visitor"]
    Client["Client (Service Requester)"]
    Provider["Provider (Worker)"]
    Admin["Platform Admin"]

    subgraph Meshwari["Meshwari Job-Post & Offers Web Platform (MVP)"]
        UC1["Browse Service Categories & Landing Info"]
        UC2["Register (Dedicated Client/Provider Routes) & Log In"]
        UC3["Create Service Post (Category, Max Price, ASAP or Date)"]
        UC4["Browse & Filter Open Service Posts Feed"]
        UC5["Submit Price Offer (<= Max Price)"]
        UC6["Compare Offers (Price, Rating, Jobs Completed, Profile)"]
        UC7["Accept Offer & Two-Way Phone Unlock"]
        UC8["Cancel & Re-open Post (Mandatory Reason, Auto-Accepted)"]
        UC9["Mark Job Done & Submit Public Star Rating"]
        UC10["Write Private Note (Admin-Only Visibility)"]
        UC11["Manage Profile & Track My Offers / Active Jobs"]
        UC12["Review Private Notes, Cancellation Logs & Suspend Providers"]
        UC13["Manage Service Categories"]
    end

    Guest --> UC1
    Guest --> UC2

    Client --> UC3
    Client --> UC6
    Client --> UC7
    Client --> UC8
    Client --> UC9
    Client --> UC10

    Provider --> UC4
    Provider --> UC5
    Provider --> UC7
    Provider --> UC11

    Admin --> UC12
    Admin --> UC13
```

---

### 4.2 Website Sitemap & User Flow Diagram (For UI/UX & Frontend)

```mermaid
flowchart TD
    Landing["Landing Page (Service Categories & How It Works)"] --> Auth["Sign Up (Client or Provider Tab) / Log In"]
    Auth --> RoleCheck{"User Role"}

    RoleCheck -- "Client" --> ClientDash["Client Dashboard (My Posts)"]
    ClientDash --> CreatePost["Create Service Post (1. Category, 2. Description Only, 3. Max Price, 4. ASAP or Date/Time)"]
    CreatePost --> OpenPost["Post Detail View (Status: Open)"]
    OpenPost --> OffersList["Incoming Offers List (Price, Star Rating, Completed Jobs)"]
    OffersList --> ProvProfile["Provider Profile View (Bio, Rating, Jobs Count)"]
    OffersList --> ChooseOffer["Click Choose Offer"]
    ChooseOffer --> AssignedPost["Active Post View (Assigned -> On the Way -> In Progress, Phones Unlocked)"]
    AssignedPost --> CancelReopen["Cancel & Re-open Modal (Allowed ONLY while Assigned; Locked once On the Way)"]
    CancelReopen --> OpenPost
    AssignedPost --> CompleteModal["Mark Job Done Modal (1-5 Star Rating + Optional Admin-Only Note)"]
    CompleteModal --> CompletedPost["Completed Post Archive"]

    RoleCheck -- "Provider" --> PostFeed["Open Service Posts Feed (Filter by Category, City, ASAP, Max Price)"]
    PostFeed --> PostView["Post Detail View (Client Phone Hidden)"]
    PostView --> SubmitOffer["Submit Offer Form (Offered Price <= Max Price)"]
    SubmitOffer --> MyOffers["Provider Dashboard (Pending / Accepted / Rejected / Cancelled)"]
    MyOffers --> ActiveJob["Active Job View (Client Phone Unlocked + Left Place & Start Job Buttons)"]
    RoleCheck -- "Provider" --> EditProfile["Provider Profile (Bio, Avatar, Rating & Jobs Stats)"]

    RoleCheck -- "Admin" --> AdminDash["Admin Moderation Dashboard"]
    AdminDash --> PrivateNotes["Private Client Notes & Cancellation Reasons Inbox"]
    PrivateNotes --> SuspendBtn["Suspend / Unsuspend Provider Account"]
    AdminDash --> ManageCats["Manage Service Categories"]
```

---

### 4.3 End-to-End Sequence Diagram (`/v1` NestJS Auth, Transactions & Admin Moderation)

```mermaid
sequenceDiagram
    actor C as Client Web
    participant FE as Web Frontend
    participant BE as NestJS API (/v1)
    participant DB as PostgreSQL (TypeORM)
    actor P as Provider Web
    actor AD as Admin Web

    C->>FE: Register (Client tab) with no role field
    FE->>BE: POST /v1/auth/register/client
    BE->>DB: Hardcode role=client, bcrypt hash, store refresh_token_hash + expires_at
    DB-->>FE: 201 Created + Access JWT (15m) + Opaque Refresh Token

    C->>FE: Create Service Post (Category, Max Price, ASAP or Date/Time)
    FE->>BE: POST /v1/posts (actor from req.user.sub)
    BE->>DB: Insert JOB_POSTS (status = open)
    DB-->>FE: 201 PostResponseDto (no phone)

    P->>FE: Browse Open Posts Feed (bounded pagination)
    FE->>BE: GET /v1/posts?limit=20&categoryId=...
    BE->>DB: Query open posts via partial index (phones omitted by DTO)
    DB-->>FE: Paginated PostResponseDto list

    P->>FE: Submit price offer on post
    FE->>BE: POST /v1/posts/{id}/offers
    BE->>DB: Check not suspended, post open, offered_price <= max_price; insert OFFERS
    Note right of DB: Partial unique index prevents duplicate active bids (PG 23505 -> 409)
    DB-->>FE: 201 OfferResponseDto (status = pending)

    C->>FE: View offers sorted by whitelisted column
    FE->>BE: GET /v1/posts/{id}/offers?sort=offered_price&limit=20
    BE->>DB: Verify client owns post (uniform 404 anti-oracle); return offers (no phones)
    DB-->>FE: Display offers with avg_rating and completed_jobs_count

    C->>FE: Click Choose Offer and confirm payment hold
    FE->>BE: POST /v1/posts/{id}/offers/{offerId}/accept
    BE->>DB: dataSource.transaction(manager) - Offer accepted, others rejected, insert PAYMENTS (held), postsService.assign
    BE-->>C: PostResponseDto WITH Provider phone unlocked and payment held
    BE-->>P: OfferResponseDto WITH Client phone unlocked

    alt Client Cancels While Assigned (Before Provider Departs)
        C->>FE: Submit Cancel & Re-open with mandatory reason
        FE->>BE: POST /v1/posts/{id}/cancel-and-reopen
        BE->>DB: dataSource.transaction(manager) - PAYMENTS refunded_full (100% client), insert POST_CANCELLATIONS, Offer cancelled, postsService.reopen
        BE-->>C: 100% refunded! Post is Open again and phones re-hidden
    else Provider Departs (on_the_way) then Client Cancels
        P->>FE: Click Left My Place / On the Way
        FE->>BE: POST /v1/posts/{id}/depart
        BE->>DB: Set status = on_the_way and stamp departed_at
        C->>FE: Submit Cancel & Re-open with mandatory reason
        FE->>BE: POST /v1/posts/{id}/cancel-and-reopen
        BE->>DB: dataSource.transaction(manager) - PAYMENTS split_50_50 (50% provider, 50% client), insert POST_CANCELLATIONS, Offer cancelled, postsService.reopen
        BE-->>C: 50% refunded and 50% paid to provider! Post re-opened
    else Provider Departs, Starts Job (Cancel Locked), and Completes
        P->>FE: Click Left My Place then Started Job
        FE->>BE: POST /v1/posts/{id}/depart and POST /v1/posts/{id}/start
        BE->>DB: Set status = in_progress and stamp started_at (cancel now 409)
        C->>FE: Submit 1-5 Star Rating and optional Admin-Only Note
        FE->>BE: POST /v1/posts/{id}/complete
        BE->>DB: dataSource.transaction(manager) - postsService.complete, offersService.releasePayment, insert REVIEWS & ADMIN_NOTES, recomputeStats
        DB-->>FE: 200 ReviewResponseDto (payment released, phones re-hidden)
    end

    AD->>FE: Open Admin Moderation Inbox
    FE->>BE: GET /v1/admin/moderation (@Roles admin)
    BE->>DB: Fetch paginated ADMIN_NOTES and POST_CANCELLATIONS
    DB-->>AD: Display private notes and cancellation logs
    AD->>BE: PATCH /v1/admin/users/{providerId}/suspend (blocks self-suspend 403)
    BE->>DB: Set is_suspended = true and clear refresh_token_hash + refresh_token_expires_at
```

---

### 4.4 Job Post Lifecycle State Diagram & Cancellation / Payment Hold Matrix

```mermaid
stateDiagram-v2
    [*] --> Open : Client creates post with category, description, max price, and timing

    Open --> Assigned : Client chooses offer, money placed on hold, and both phones unlock
    Open --> Cancelled : Client permanently cancels open post
    Open --> Expired : ASAP expires_at passes before any offer is accepted

    Assigned --> Open : Client cancels before departure, 100 percent refund, phones re-hidden
    Assigned --> OnTheWay : Provider leaves place, stamps departed_at, enables 50 percent cancel protection
    Assigned --> Completed : Client marks done, payment released, rating and optional admin note saved

    OnTheWay --> Open : Client cancels while provider on the way, 50-50 split, phones re-hidden
    OnTheWay --> InProgress : Provider arrives and starts job, stamps started_at, locks cancellation
    OnTheWay --> Completed : Client marks done directly, payment released

    InProgress --> Completed : Job finished, payment released, rating and optional admin note saved

    Completed --> [*]
    Cancelled --> [*]
    Expired --> [*]
```

#### Status, Cancellation & Payment Hold Matrix (Backend Enforcement Spec)

| `JOB_POSTS.status` | Meaning | Client Cancel Allowed? | Payment Hold Outcome (`PAYMENTS.status`) | Phones & Exact Address Visible? | Timestamp Stamped |
| :--- | :--- | :---: | :--- | :---: | :--- |
| **`open`** | Live on provider feed (`expires_at IS NULL OR expires_at > NOW()`) | **Yes** (permanent cancel) | No payment hold yet | No | `created_at` |
| **`assigned`** | Offer accepted; money held; provider has **not** left yet | **Yes — Cancel & Re-open** (mandatory reason) | **`refunded_full`** (100% back to Client, 0% to Provider) | **Yes (Both)** | `assigned_at` |
| **`on_the_way`** | Provider tapped *"Left my place / On the way"* | **Yes — Cancel & Re-open** (mandatory reason) | **`split_50_50`** (50% payout to Provider, 50% refund to Client) | **Yes (Both)** | `departed_at` |
| **`in_progress`** | Provider arrived and started doing the errand | **NO — Locked (`409 Conflict`)** | Stays **`held`** until completed (disputes via Admin note) | **Yes (Both)** | `started_at` |
| **`completed`** | Job done, public star rating (+ optional Admin note) saved | No *(Terminal)* | **`released`** (100% minus optional platform fee to Provider) | No (re-hidden) | `completed_at` |
| **`cancelled`** | Permanently cancelled by client while `open` | No *(Terminal)* | None | No | `cancelled_at` |
| **`expired`** | Unassigned ASAP post passed its client-chosen `expires_at` | No *(Terminal)* | None | No | `expires_at` |

> [!TIP]
> **Anti-Abuse Protection:** Recording `assigned_at`, `departed_at`, `post_status_at_cancel`, and the client's mandatory cancellation `reason` lets the Admin immediately catch a dishonest provider who taps `on_the_way` 3 seconds after assignment just to farm a 50% cancellation payout — Admin can suspend the provider and review/reverse the payout.

---

### 4.5 Offer (Bid) Lifecycle State Diagram

```mermaid
stateDiagram-v2
    [*] --> Pending : Provider submits offer at or below max price

    Pending --> Accepted : Client chooses this offer and both phones unlock
    Pending --> Rejected : Client chooses another offer or cancels post
    Pending --> Withdrawn : Provider withdraws before selection

    Accepted --> Cancelled : Client cancels and re-opens post with mandatory reason

    Rejected --> [*]
    Withdrawn --> [*]
    Cancelled --> [*]
```

---

### 4.6 Final 9-Table Database ERD (Acyclic PostgreSQL / TypeORM Schema)

> [!IMPORTANT]
> **Key Schema Guarantees (Put Directly in `InitMeshwari` Migration):**
> - **9 Lean Tables, Zero Circular FKs:** No `accepted_offer_id` on `JOB_POSTS`. The partial unique index `uq_one_accepted_offer_per_post` on `OFFERS` is the single source of truth.
> - **Escrow Hold Per Accepted Offer (`PAYMENTS`):** Linked **`1-to-1` to `OFFERS` (`UNIQUE(offer_id)`)**, NOT `UNIQUE(post_id)`, so if a post is cancelled & re-opened, accepting a new offer cleanly creates a fresh payment hold without colliding!
> - **Bounded Refresh Tokens on `USERS`:** Both `refresh_token_hash` (SHA-256) and **`refresh_token_expires_at` (`timestamptz`)** are stored and verified on `/v1/auth/refresh`, and cleared together on `/v1/auth/logout` and admin suspension.
> - **PostgreSQL Native Types:** `uuid` PKs, `text` strings + `CHECK` constraints, `timestamptz`, `numeric(12,2)` for money (integer minor-unit math in service for 50/50 splits), `onDelete: 'RESTRICT'` default, `synchronize: false`.

```mermaid
erDiagram
    USERS ||--o| PROVIDER_PROFILES : "has profile"
    SERVICE_CATEGORIES ||--o{ JOB_POSTS : "classifies"
    USERS ||--o{ JOB_POSTS : "creates as client"
    USERS ||--o{ JOB_POSTS : "assigned as provider"
    JOB_POSTS ||--o{ OFFERS : "receives"
    USERS ||--o{ OFFERS : "submits as provider"
    JOB_POSTS ||--o{ PAYMENTS : "tracks holds"
    OFFERS ||--o| PAYMENTS : "settled via"
    USERS ||--o{ PAYMENTS : "paid by client"
    USERS ||--o{ PAYMENTS : "payout to provider"
    JOB_POSTS ||--o{ POST_CANCELLATIONS : "logs reopen cancels"
    OFFERS ||--o| POST_CANCELLATIONS : "cancelled in"
    USERS ||--o{ POST_CANCELLATIONS : "cancelled by client"
    USERS ||--o{ POST_CANCELLATIONS : "affected provider"
    JOB_POSTS ||--o| REVIEWS : "rated by"
    USERS ||--o{ REVIEWS : "rates"
    USERS ||--o{ REVIEWS : "receives rating"
    JOB_POSTS ||--o| ADMIN_NOTES : "has private note"
    USERS ||--o{ ADMIN_NOTES : "submitted by client"
    USERS ||--o{ ADMIN_NOTES : "about provider"

    USERS {
        uuid id PK
        text full_name
        text email UK
        text phone UK "revealed ONLY while status in assigned, on_the_way, in_progress"
        text password_hash "bcrypt cost >= 10, never in DTOs"
        text refresh_token_hash "nullable, indexed, SHA-256 hex digest"
        timestamptz refresh_token_expires_at "nullable, verified on refresh"
        text role "CHECK: client, provider, admin"
        text city
        text avatar_url "nullable"
        boolean is_suspended "default false, blocks new offers"
        timestamptz created_at
    }

    PROVIDER_PROFILES {
        uuid id PK
        uuid user_id FK "UNIQUE 1-to-1 with USERS"
        text bio "nullable"
        text verification_status "CHECK: unverified, pending, verified, rejected"
        text id_document_url "nullable"
        numeric avg_rating "NUMERIC 3,2 default 0"
        int completed_jobs_count "default 0"
        timestamptz updated_at
    }

    SERVICE_CATEGORIES {
        uuid id PK
        text name_ar
        text name_en
        text slug UK
        text icon_name
        boolean is_active "default true"
    }

    JOB_POSTS {
        uuid id PK
        uuid client_id FK "indexed"
        uuid category_id FK "indexed"
        uuid assigned_provider_id FK "nullable, indexed, reset on reopen"
        text description "required, no custom title; card uses category"
        text city
        text area "visible on public feed"
        text exact_address "nullable, revealed ONLY while active"
        numeric latitude "NUMERIC 9,6 nullable, revealed ONLY while active"
        numeric longitude "NUMERIC 9,6 nullable, revealed ONLY while active"
        numeric max_price "NUMERIC 12,2 CHECK > 0"
        text timing_type "CHECK: asap, scheduled"
        timestamptz scheduled_at "required if scheduled, null if asap"
        timestamptz expires_at "required future expiry if asap, null if scheduled"
        text status "CHECK: open, assigned, on_the_way, in_progress, completed, cancelled, expired"
        timestamptz assigned_at "nullable, reset on reopen"
        timestamptz departed_at "nullable, reset on reopen, triggers 50 pct cancel rule"
        timestamptz started_at "nullable, locks cancellation once in_progress"
        timestamptz completed_at "nullable"
        timestamptz cancelled_at "nullable, permanent cancel while open"
        timestamptz created_at
    }

    OFFERS {
        uuid id PK
        uuid post_id FK "indexed, partial UK when accepted"
        uuid provider_id FK "indexed, partial UK with post_id when active"
        numeric offered_price "NUMERIC 12,2 CHECK > 0 and service enforces <= max_price"
        text note "nullable"
        text status "CHECK: pending, accepted, rejected, cancelled, withdrawn"
        timestamptz created_at
    }

    PAYMENTS {
        uuid id PK
        uuid post_id FK "indexed"
        uuid offer_id FK "UNIQUE 1-to-1 with accepted offer"
        uuid client_id FK "indexed"
        uuid provider_id FK "indexed"
        numeric total_amount "NUMERIC 12,2 CHECK > 0"
        numeric provider_payout_amount "NUMERIC 12,2 default 0"
        numeric client_refund_amount "NUMERIC 12,2 default 0"
        numeric platform_fee_amount "NUMERIC 12,2 default 0"
        text status "CHECK: held, released, refunded_full, split_50_50"
        timestamptz held_at
        timestamptz settled_at "nullable"
    }

    POST_CANCELLATIONS {
        uuid id PK
        uuid post_id FK "indexed"
        uuid offer_id FK "UNIQUE"
        uuid client_id FK "indexed"
        uuid provider_id FK "indexed"
        text post_status_at_cancel "CHECK: assigned, on_the_way"
        text reason "mandatory non-empty reason"
        text admin_status "CHECK: unread, reviewed, action_taken"
        timestamptz created_at
    }

    REVIEWS {
        uuid id PK
        uuid post_id FK "UNIQUE 1 review per completed post"
        uuid client_id FK "indexed"
        uuid provider_id FK "indexed"
        int rating "CHECK BETWEEN 1 AND 5"
        timestamptz created_at
    }

    ADMIN_NOTES {
        uuid id PK
        uuid post_id FK "UNIQUE strictly admin-only table"
        uuid client_id FK "indexed"
        uuid provider_id FK "indexed"
        text note_text
        text admin_status "CHECK: unread, reviewed, action_taken"
        text admin_action_log "nullable"
        timestamptz created_at
    }
```

#### Mandatory Constraints & Indexes (`InitMeshwari` Migration)
- **Concurrency & uniqueness (`PG 23505` -> `409 Conflict`):**
  - `CREATE UNIQUE INDEX uq_one_accepted_offer_per_post ON offers (post_id) WHERE status = 'accepted';`
  - `CREATE UNIQUE INDEX uq_one_active_offer_per_provider_post ON offers (post_id, provider_id) WHERE status IN ('pending', 'accepted');`
  - `UNIQUE` constraints on `provider_profiles(user_id)`, `payments(offer_id)`, `reviews(post_id)`, `admin_notes(post_id)`, and `post_cancellations(offer_id)`.
- **Data integrity & accounting `CHECK`s:**
  - `max_price > 0`, `offered_price > 0`, `total_amount > 0`, `rating BETWEEN 1 AND 5`.
  - **Payment accounting conservation:** `CHECK (status = 'held' OR provider_payout_amount + client_refund_amount + platform_fee_amount = total_amount)`.
  - **Timing consistency:** `CHECK ((timing_type = 'asap' AND expires_at IS NOT NULL AND scheduled_at IS NULL) OR (timing_type = 'scheduled' AND scheduled_at IS NOT NULL AND expires_at IS NULL))`.
  - **Map pin consistency:** `CHECK ((latitude IS NULL AND longitude IS NULL) OR (latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180))`.
  - `CHECK` constraints on `role`, `verification_status`, `timing_type`, `status`, `post_status_at_cancel`, and `admin_status`.
- **Partial Feed & Moderation Indexes (with `id DESC` tie-breaker):**
  - `CREATE INDEX idx_job_posts_open_cat_city ON job_posts (category_id, city, created_at DESC, id DESC) WHERE status = 'open';`
  - `CREATE INDEX idx_job_posts_open_city ON job_posts (city, created_at DESC, id DESC) WHERE status = 'open';`
  - `CREATE INDEX idx_admin_notes_unread ON admin_notes (created_at DESC, id DESC) WHERE admin_status = 'unread';`
  - `CREATE INDEX idx_post_cancellations_unread ON post_cancellations (created_at DESC, id DESC) WHERE admin_status = 'unread';`
- **Explicit Child FK & Auth Lookup Indexes:**
  - `users(refresh_token_hash)` (partial `WHERE refresh_token_hash IS NOT NULL`), `job_posts(client_id)`, `job_posts(category_id)`, `job_posts(assigned_provider_id)`, `offers(post_id)`, `offers(provider_id)`, `payments(post_id)`, `payments(client_id)`, `payments(provider_id)`, `post_cancellations(post_id)`, `post_cancellations(client_id)`, `post_cancellations(provider_id)`, `reviews(client_id)`, `reviews(provider_id)`, `admin_notes(client_id)`, `admin_notes(provider_id)`.

---

### 4.7 NestJS Modular Monolith Architecture & One-Way Module DAG

```mermaid
flowchart TB
    subgraph Clients["Responsive Web Frontend (React or Next.js + Tailwind + Leaflet/OSM Map Pin)"]
        WebApp["Client Portal · Provider Portal · Admin Console"]
    end

    subgraph NestApp["NestJS Modular Monolith (/v1 + Swagger /docs)"]
        Pipeline["Global Pipeline: APP_GUARD (JwtAuth + Roles) -> ValidationPipe -> TimingInterceptor -> HttpErrorFilter (23505 -> 409)"]
        Core["CoreModule (ConfigModule + Joi + registerAs, TypeOrmModule synchronize=false)"]

        subgraph FeatureDAG["Strict 6-Layer One-Way Module DAG (Service-Only Exports, Zero forwardRef)"]
            AdminMod["Layer 6: AdminModule (Moderation controllers only)"]
            ReviewsMod["Layer 5: ReviewsModule (owns: REVIEWS, ADMIN_NOTES)"]
            OffersMod["Layer 4: OffersModule (owns: OFFERS, PAYMENTS, POST_CANCELLATIONS)"]
            PostsMod["Layer 3: PostsModule (owns: JOB_POSTS)"]
            AuthMod["Layer 2: AuthModule (JWT, Refresh, APP_GUARDs)"]
            ProvMod["Layer 2: ProvidersModule (owns: PROVIDER_PROFILES)"]
            UsersMod["Layer 1: UsersModule (owns: USERS)"]
            CatsMod["Layer 1: CategoriesModule (owns: SERVICE_CATEGORIES)"]
        end
    end

    subgraph Data["Data & Media"]
        PG[("PostgreSQL (InitMeshwari Migration + Idempotent Seeders)")]
        Blob["File Storage (Avatars & Optional Uploads)"]
    end

    WebApp -- "HTTPS REST JSON (/v1)" --> Pipeline
    Pipeline --> AdminMod
    Pipeline --> OffersMod
    Pipeline --> ReviewsMod
    Pipeline --> PostsMod
    Pipeline --> AuthMod
    Pipeline --> ProvMod
    Pipeline --> UsersMod
    Pipeline --> CatsMod

    AdminMod --> UsersMod
    AdminMod --> ProvMod
    AdminMod --> CatsMod
    AdminMod --> OffersMod
    AdminMod --> ReviewsMod

    ReviewsMod --> PostsMod
    ReviewsMod --> OffersMod
    ReviewsMod --> ProvMod

    OffersMod --> PostsMod
    OffersMod --> ProvMod
    OffersMod --> UsersMod

    PostsMod --> UsersMod
    PostsMod --> CatsMod

    AuthMod --> UsersMod
    AuthMod --> ProvMod

    ProvMod --> UsersMod

    Core --> PG
    UsersMod --> PG
    UsersMod --> Blob
    ProvMod --> PG
    CatsMod --> PG
    PostsMod --> PG
    OffersMod --> PG
    ReviewsMod --> PG
```

---

### 4.8 Locked NestJS Repository Structure (`meshwari-backend/`)

```text
meshwari-backend/
├── .env                                    # Local secrets (gitignored)
├── .env.example                            # Required env var placeholders (committed)
├── .gitignore
├── .prettierrc
├── eslint.config.mjs
├── docker-compose.yml                      # Local PostgreSQL container for each dev
├── nest-cli.json                           # Enables @nestjs/swagger CLI plugin
├── package.json
├── tsconfig.json
├── tsconfig.build.json
├── README.md                               # Setup steps, folder ownership & Git rules
│
└── src/
    ├── main.ts                             # Bootstraps app, mounts Swagger at /docs, listens on PORT
    ├── configure-app.ts                    # Prefix 'v1', CORS, ValidationPipe, HttpErrorFilter, TimingInterceptor, enableShutdownHooks()
    ├── core.module.ts                      # ConfigModule (Joi + registerAs) + TypeOrmModule.forRootAsync (synchronize: false)
    ├── app.module.ts                       # Imports CoreModule + 8 feature modules + global APP_GUARDs
    │
    ├── config/                             # Day 1 together — validated, typed env config
    │   ├── env.validation.ts               # Joi schema (NODE_ENV, PORT, DATABASE_URL, JWT_SECRET, JWT_EXPIRES_IN, REFRESH_TTL_DAYS)
    │   ├── database.config.ts              # registerAs('database', ...)
    │   └── jwt.config.ts                   # registerAs('jwt', ...)
    │
    ├── database/                           # Day 1 together + Dev 3 seed
    │   ├── data-source.ts                  # TypeORM DataSource for migrations (synchronize: false)
    │   ├── seed.ts                         # Dev 3 — idempotent deterministic-UUID seeder (admin, clients, providers, categories, posts)
    │   └── migrations/
    │       └── 1764140000000-InitMeshwari.ts   # All 9 tables, text + CHECKs, partial & child-FK indexes
    │
    ├── common/                             # Day 1 together — cross-cutting HTTP infrastructure ONLY
    │   ├── http-error.filter.ts            # Unified error envelope + PG 23505 -> 409 Conflict
    │   ├── timing.interceptor.ts           # RxJS finalize() HTTP latency logging
    │   └── validation-exception.factory.ts # Structured field-level validation errors
    │
    ├── users/                              # BE Dev 1 (Layer 1) — owns USERS table
    │   ├── users.module.ts                 # Exports UsersService ONLY
    │   ├── users.controller.ts             # GET/PATCH /v1/users/me
    │   ├── users.service.ts                # create(manager?), find, toggle is_suspended, save/clear refresh hash + expires_at
    │   ├── entities/user.entity.ts
    │   └── dto/                            # update-user.dto.ts, user-response.dto.ts (strips password_hash & refresh_token_hash)
    │
    ├── categories/                         # BE Dev 1 (Layer 1) — owns SERVICE_CATEGORIES table
    │   ├── categories.module.ts            # Exports CategoriesService ONLY
    │   ├── categories.controller.ts        # @Public() GET /v1/categories; @Roles('admin') POST/PATCH
    │   ├── categories.service.ts
    │   ├── entities/service-category.entity.ts
    │   └── dto/                            # create-category.dto.ts, update-category.dto.ts, category-response.dto.ts
    │
    ├── providers/                          # BE Dev 1 (Layer 2) — owns PROVIDER_PROFILES table
    │   ├── providers.module.ts             # Imports UsersModule; exports ProvidersService ONLY
    │   ├── providers.controller.ts         # GET /v1/providers/:id, PATCH /v1/providers/me
    │   ├── providers.service.ts            # createProfile(manager?), public profile, edit bio, recomputeStats(manager, ...)
    │   ├── entities/provider-profile.entity.ts
    │   └── dto/                            # update-provider-profile.dto.ts, provider-response.dto.ts (no phone, no admin notes)
    │
    ├── auth/                               # BE Dev 1 (Layer 2) — JWT, refresh tokens & global RBAC guards
    │   ├── auth.module.ts                  # Imports UsersModule, ProvidersModule
    │   ├── auth.controller.ts              # @Public() register/client, register/provider, login, refresh; JWT logout (204)
    │   ├── auth.service.ts                 # Transactional register/provider; uniform 401 login; refresh rotation + expiry check
    │   ├── jwt.strategy.ts
    │   ├── jwt-auth.guard.ts               # Global APP_GUARD (getAllAndOverride for @Public())
    │   ├── roles.guard.ts                  # Global APP_GUARD (getAllAndOverride for @Roles())
    │   ├── public.decorator.ts             # @Public()
    │   ├── roles.decorator.ts              # @Roles('client' | 'provider' | 'admin')
    │   ├── current-user.decorator.ts       # @CurrentUser()
    │   ├── refresh-token.util.ts           # Opaque CSPRNG SHA-256 generator & hasher
    │   └── dto/                            # register.dto.ts (NO role field!), login.dto.ts, refresh-token.dto.ts
    │
    ├── posts/                              # BE Dev 2 (Layer 3) — owns JOB_POSTS table
    │   ├── posts.module.ts                 # Imports UsersModule, CategoriesModule; exports PostsService ONLY
    │   ├── posts.controller.ts             # POST /v1/posts, GET /v1/posts, GET /v1/posts/mine (ABOVE :id!), GET /v1/posts/:id, POST /v1/posts/:id/depart, POST /v1/posts/:id/start
    │   ├── posts.service.ts                # CRUD + provider status transitions (depart/start) + tx helpers: assign, reopen, complete, cancel
    │   ├── entities/job-post.entity.ts
    │   └── dto/                            # create-post.dto.ts (description only, no title), filter-posts.dto.ts, post-response.dto.ts (phone guard across assigned/on_the_way/in_progress)
    │
    ├── offers/                             # BE Dev 2 (Layer 4) — owns OFFERS, PAYMENTS & POST_CANCELLATIONS tables
    │   ├── offers.module.ts                # Imports PostsModule, ProvidersModule, UsersModule; exports OffersService ONLY
    │   ├── offers.controller.ts            # POST/GET /v1/posts/:id/offers, accept (creates hold), cancel-and-reopen (100% or 50/50), cancel open post, GET /v1/offers/mine
    │   ├── offers.service.ts               # offered_price <= max_price, suspension guard, atomic accept+hold, 2-tier cancel settlement (409 if in_progress), releasePayment(manager)
    │   ├── entities/                       # offer.entity.ts, payment.entity.ts, post-cancellation.entity.ts
    │   └── dto/                            # create-offer.dto.ts, filter-offers.dto.ts, cancel-reopen.dto.ts, offer-response.dto.ts
    │
    ├── reviews/                            # BE Dev 3 (Layer 5) — owns REVIEWS & ADMIN_NOTES tables
    │   ├── reviews.module.ts               # Imports PostsModule, OffersModule, ProvidersModule; exports ReviewsService ONLY
    │   ├── reviews.controller.ts           # POST /v1/posts/:id/complete
    │   ├── reviews.service.ts              # Atomic tx: postsService.complete(manager), offersService.releasePayment(manager), insert review + optional admin note, recomputeStats(manager)
    │   ├── entities/                       # review.entity.ts, admin-note.entity.ts (never exposed in non-admin DTOs)
    │   └── dto/                            # complete-post.dto.ts (rating 1-5 + optional privateNote), review-response.dto.ts
    │
    └── admin/                              # BE Dev 3 (Layer 6) — Moderation console (no own tables)
        ├── admin.module.ts                 # Imports UsersModule, ProvidersModule, CategoriesModule, OffersModule, ReviewsModule
        ├── admin.controller.ts             # @Roles('admin') GET /v1/admin/moderation, PATCH /v1/admin/users/:id/suspend, moderation status updates
        ├── admin.service.ts                # Delegates to exported services; blocks self-suspension (403)
        └── dto/                            # suspend-user.dto.ts, update-moderation-status.dto.ts, moderation-response.dto.ts
```

> [!TIP]
> **Day-1 NestJS Reminders:**
> 1. **Check NestJS version & module mode on Day 1:** Use the current stable NestJS release (`@nestjs/core` v11+) and decide **Native ESM** (`"type": "module"` -> append `.js` to relative imports + wrap TypeORM relations in `Relation<T>`) vs. **CommonJS** (omit `.js` extensions) before the first commit.
> 2. **Route order in `posts.controller.ts`:** Declare `GET /v1/posts/mine` **above** `GET /v1/posts/:id` so `ParseUUIDPipe` does not reject `"mine"` with `400`.
> 3. **Transaction propagation:** Whenever a service orchestrates a multi-table write (`register/provider`, `accept`, `cancel-and-reopen`, `complete`), pass `manager: EntityManager` to every collaborating service helper so zero queries leak outside the transaction.

---

## 5. 12-Day Bootcamp Split (8-Person Team)

| Layer / Track | Member | Owned Modules / Tables | Core Deliverables |
| :--- | :--- | :--- | :--- |
| **UI/UX** | **Designer 1** | Client & Public UI | Design System, Landing Page, Create Service Post, Client "My Posts", Offers List, Provider Profile Modal, Assigned Phone Card + Cancel/Complete Modals. |
| **UI/UX** | **Designer 2** | Provider, Auth & Admin UI | Sign Up / Log In, Open Posts Feed, Submit Offer Modal (`<= max_price`), Provider "My Offers & Active Jobs", Provider Settings, Admin Moderation Console. |
| **Frontend** | **FE Dev 1** | Auth & Profiles | Landing Page, Auth (Client/Provider Signup + Refresh/Logout), Provider Public Profile, Account Settings. |
| **Frontend** | **FE Dev 2** | Client Journey | Create Post Form, Client "My Posts", Offers Comparison (sort/filter), Accept Offer + Unlocked Phone Card, Cancel & Re-open Modal, Complete + Rating + Admin-Note Modal. |
| **Frontend** | **FE Dev 3** | Provider & Admin Journey | Open Posts Feed (filters + pagination), Submit Offer (`<= max_price` UI validation), Provider "My Offers & Active Jobs" (Unlocked Client Phone), Admin Moderation & Suspend Console. |
| **Backend** | **BE Dev 1** | Layers 1–2: `users/`, `categories/`, `providers/`, `auth/` | Shared `CoreModule` + `configureApp` (Day 1 together), fail-closed `APP_GUARD` + `@Public()` + `@Roles()`, `/v1/auth/register/client` & `/v1/auth/register/provider`, SHA-256 refresh rotation + expiry, user/provider DTOs, categories CRUD, suspend logic. |
| **Backend** | **BE Dev 2** | Layers 3–4: `posts/`, `offers/` | `JOB_POSTS`, `OFFERS`, `PAYMENTS`, `POST_CANCELLATIONS`; bounded feed & offers Query DTOs + lazy ASAP expiry; `depart`/`start` transitions; `offered_price <= max_price` & suspension guards; two-way phone DTO gating; atomic `accept` (payment hold) and 2-tier `cancel-and-reopen` (100% refund vs 50/50 split) transactions. |
| **Backend** | **BE Dev 3** | Layers 5–6: `reviews/`, `admin/` + DB Seed & E2E | `REVIEWS`, `ADMIN_NOTES`; atomic `complete` flow (`releasePayment` + stats recomputation); `@Roles('admin')` moderation inbox & self-suspend protection; `InitMeshwari` migration review + deterministic UUID `seed.ts` + Supertest E2E suite (`configureApp`). |

### Recommended 12-Day Execution Cadence
- **Day 1:** Initialize repo on `main` together (`CoreModule`, `configure-app.ts`, Swagger `/docs`, empty 8 modules) -> each BE dev pushes 4–5 Day-1 Swagger stub endpoints so Frontend can start immediately.
- **Day 2:** Lock `InitMeshwari` migration + `seed.ts`, verify `docker-compose up` Postgres across all 3 BE laptops.
- **Days 3–7:** Implement all `P0` endpoints + real PostgreSQL transactions & DTO phone-privacy guards.
- **Days 8–10:** Integrate FE <-> BE end-to-end, wire Admin Moderation + suspension, run Supertest regression tests.
- **Days 11–12:** Bug bash, deploy live demo with realistic seeded data, and rehearse pitch.

---

## 6. Open Decisions Handoff — For the UI/UX Team

> [!TIP]
> Share this table directly with your **2 UI/UX designers** (and Frontend team) so they can finalize UX decisions before wireframes lock. Backend defaults are noted so Backend devs are not blocked while waiting!

| # | Decision Topic | Question for UI/UX Team | Suggested Safe Default (If Unsure) |
| :---: | :--- | :--- | :--- |
| **UX-1** | **Offer Edit / Withdraw** | Can a Provider **edit or withdraw** their `Pending` offer before the Client picks someone? | Allow **Withdraw** (and/or Edit price `<= max_price`) while `Pending`; keep 1 active offer per provider per post. |
| **UX-2** | **Completion Trigger** | Does the **Client** directly click *"Mark Done & Rate"*, OR does the **Provider** click *"Mark Work Done"* first to notify the Client to confirm & rate? | **Client clicks directly** for simplest MVP; optionally add a *"Notify Client I'm Done"* button for Providers. |
| **UX-3** | **Payment Hold & 50% Penalty UI** | Payment is **held on offer acceptance** (simulated escrow for 12-day MVP): should the UI show a quick **Simulated Card / Hold Confirmation Modal** + an explicit **"50% fee applies if cancelled after provider is on the way"** warning? | **Instant Hold Confirmation Modal** (no real bank gateway needed for MVP) + clear 50% warning inside Cancel Modal when `on_the_way`. |
| **UX-4** | **Provider Verification Gate** | Can any new Provider bid immediately, or should they wait for Admin ID approval? | Allow bidding immediately; optionally add a simple Admin-toggled **"Verified" badge** UI. |
| **UX-5** | **Provider Rating Visibility** | On their own dashboard, does a Provider see **only their overall star average** (more private for clients), or individual per-job star scores? *(Note: Written notes are ALWAYS Admin-only.)* | Show **overall average + total completed jobs** only. |
| **UX-6** | **Map Pin Requirement & ASAP Expiry Picker** | Location uses **City + Area dropdown + Leaflet Map Pin** (pin hidden until offer accepted): should dropping a map pin be **required** or **optional**? And should ASAP expiry offer quick presets (`1h / 3h / 6h / Custom`)? | **Optional map pin** (with *"Use My Location"* button) + quick ASAP expiry presets (`1h / 3h / 6h / Custom`). |
| **UX-7** | **Re-opened Post Edge Case** | When a Client **Cancels & Re-opens** a post: (a) Can the previously cancelled provider bid again on that same post? (b) Should previously `rejected` offers stay rejected or re-open? | **(a) Block the cancelled provider** from re-bidding on that same post; **(b) Keep old rejected offers closed** so fresh available providers bid (cleanest for `ASAP` posts!). |
| **UX-8** | **Contact UX & Language** | Should unlocked phone cards include 1-click **Call (`tel:`)** & **WhatsApp (`wa.me`)** buttons? Will the website be **Arabic (RTL)**, **English (LTR)**, or bilingual? | Include **Call + WhatsApp** quick buttons; decide RTL/LTR on Day 1 before Frontend scaffolding. |
