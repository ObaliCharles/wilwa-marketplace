# Second-Hand module

An additive pre-owned marketplace. Listings and interest requests are separate MongoDB collections; they are not shop products, orders, cart entries, or paid transactions.

## Feature flag

- Set `SECOND_HAND_ENABLED=true` at build/runtime to enable the module.
- `next.config.mjs` exposes the same boolean to client navigation as `NEXT_PUBLIC_SECOND_HAND_ENABLED`.
- Unset/false disables homepage promotion, navigation, pages, cron processing, and all module APIs (404).
- No credentials or dependencies were added.

## Collections and indexes

- `secondHandListings` (`SecondHandListing`): owner, text, category, UGX integer price, condition, Cloudinary images and SHA-256 content hashes, curated Area location, defects, category attributes, admin-only IMEI (`select: false`), state/timestamps, moderation flags, and state history. Indexes cover status/category/date, seller/status, district, expiry and text search.
- `secondHandRequests` (`SecondHandRequest`): unique annual `WH-YYYY-NNN` reference, listing/buyer/seller IDs, immutable `priceAtRequest`, state, buyer message/contact preference, admin assignment/notes/contact log, state history, timestamps, and reserved dormant fields. Indexes cover listing/status, buyer/date, seller/date, status/date, unique reference, and one active request per buyer/listing. Different buyers can each request the same item.
- `secondHandReports` (`SecondHandReport`): unique reporter/listing pair, reason, details, status and admin note.
- `secondHandCounters` (`SecondHandCounter`): atomic per-year request reference counter.
- `secondHandMessageTemplates` (`SecondHandMessageTemplate`): admin-editable Call/WhatsApp scripts.
- `secondHandSellerRestrictions` (`SecondHandSellerRestriction`): Second-Hand-only suspension state, isolated from global user account and shop access.

## Limits and behavior

Defined in `lib/secondHandConfig.js`: 5 active or pending listings per user; 5 interest submissions per hour; 8 images at 5 MB each; 30-day listing life; 14-day stale PENDING/SELLER_CONTACTED request expiry; overdue at 24 hours; amber age at 12 hours; flag seller/listings for admin review after 3 upheld reports. Expiry reminders are sent 2 days before listing expiry.

- `PENDING` request is a non-binding interest request; no order, reservation, or sale is created.
- Sellers/admins record request outcomes; buyer/seller phone details exist only on profiles and are returned only from admin endpoints or to the signed-in owner via `/api/second-hand/me`.
- Public listing serializers omit seller IDs, phones, email, IMEI and internal flags. Seller request serializers omit both parties' profile contact details and admin-only data.
- Listing edit changes to description/photos trigger moderation again; price-only changes stay active. Removal is soft. Seller suspensions only restrict Second-Hand and remove that seller's active/pending listings.
- Phone OTP is not implemented in the current repository. First listing requires a profile phone and the existing verified status (`verificationStatus === VERIFIED` or legacy `isVerified`); this is a documented approximation, not proof of phone OTP verification.
- Image duplicate hashes are exact SHA-256 hashes of compressed upload bytes. They flag exact matches, not perceptual near-duplicates.
- The app has no analytics provider/event helper, so product analytics events are deferred. Favourite and saved-search collections/UI are deferred until core QA.
- Repository rate limiting is in-memory per app process; it is consistent with existing helpers but not shared across Vercel instances.
- Area choices use the existing seeded `Area` collection. Production data quality and coverage are deployment-dependent.
- Request notifications go through the existing `notifyUsers` system. Notification delivery failures are logged and do not fail a successfully persisted write.

## Scheduled jobs

`maintainSecondHand` is registered in the existing Inngest endpoint and runs hourly. It atomically expires listings and stale requests, sends a one-time two-day listing expiry reminder, and atomically flags/notifies admins about requests with no seller response after 24 hours. Inngest's existing signed endpoint protects execution; no separate Vercel Cron secret is needed.

## Routes

- Public/user: `GET/POST /api/second-hand`; `GET/PATCH/DELETE /api/second-hand/[id]`; `/interest`, `/report`, `/renew`, `/mark-sold` under a listing; `/upload`; `/me`; `/my-listings`; `/my-requests`; `/seller-requests`; `PATCH /api/second-hand/requests/[id]`.
- Admin: `/api/admin/second-hand/listings` (GET/PATCH moderation and Second-Hand-only seller restriction); `/requests` and `/requests/[id]`; `/reports`; `/analytics`; `/templates` (GET/POST/PATCH/DELETE).
- Pages: `/second-hand`, `/second-hand/[id]`, `/second-hand/post`, `/account/second-hand`, `/admin/second-hand`, `/admin/second-hand/requests/[id]`.

## Existing files modified

- `app/admin/layout.jsx`: feature-flagged admin navigation entry.
- `app/api/inngest/route.js`, `config/inngest.js`: register the isolated hourly maintenance function.
- `app/page.jsx`, `components/MegaStoreHome.jsx`: feature-flagged homepage sell/recent-item/nearby sections; nearby button reuses existing `nearMe=1` marketplace behavior. The homepage file also contains the earlier user-requested section placement/sizing edits.
- `components/Navbar.jsx`: feature-flagged account navigation entry.
- `next.config.mjs`: exposes the strict boolean feature flag to client components.

No shop Product, Order, cart, checkout, stock or shop dashboard models/flows were modified. No dependency was added.

## Branch and commits

Work is on `feature/second-hand`, created from the checked-out `development` commit. No push or merge to `main` was made.
