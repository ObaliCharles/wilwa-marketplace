# Second-Hand manual QA

## Automated checks completed

- `npm run lint` — passed after initial implementation.
- `NEXT_DIST_DIR=.next-second-hand npm run build` — passed twice; Next.js completed compilation, validity/type checks, static generation and route tracing.
- Dedicated standalone TypeScript/test scripts are not configured for this JavaScript repository.

## Staging runtime checks still required

- [ ] With `SECOND_HAND_ENABLED` unset/false, homepage/nav omit Second-Hand; module pages 404; module APIs return 404; cron skips.
- [ ] Set `SECOND_HAND_ENABLED=true` at build and runtime. Homepage banner and six-item rail render; nearby action opens existing near-me flow; navbar/admin link appears.
- [ ] A signed-in buyer without a shop can create and submit a listing; unsigned users return to the posting form after sign-in.
- [ ] A draft survives reload/reopen; image compression, eight-image limit, removal/reordering and upload validation work on mobile.
- [ ] Unverified/no-phone seller cannot submit; approved active listing is public; draft, pending, rejected, sold, expired and removed listings stay hidden.
- [ ] Search, condition/category/district/price filters, sorting, pagination, empty state and detail metadata work.
- [ ] Public detail and public APIs contain no phone, email, seller ID, internal flags or IMEI. Seller/buyer request APIs contain no other party contact details or admin notes. Admin queue/detail alone can access profile phones and IMEI.
- [ ] Seller cannot request their own item. Multiple buyers can create requests; duplicate active requests by one buyer are rejected, including a concurrent duplicate. Interest never changes listing/order/cart state.
- [ ] `priceAtRequest` remains unchanged after price edits. Invalid state transitions and cross-user writes fail with 400/403/404/409.
- [ ] Seller can confirm/decline/unavailable; buyer can cancel open requests; admin can assign, log call/WhatsApp, note, transition, moderate and resolve reports.
- [ ] Mark sold/remove/expire makes remaining open requests unavailable and notifies buyers. Repeat outcomes/report flags and seller restrictions affect only Second-Hand.
- [ ] Hourly Inngest job expires listings, sends one reminder, expires stale requests and flags overdue requests idempotently.
- [ ] Existing shop registration/product management, stock, cart, checkout, orders and shop dashboards still behave as before.

Database, authenticated user, Cloudinary, Inngest and real browser QA require deployment credentials and a seeded staging environment and were not run locally.
