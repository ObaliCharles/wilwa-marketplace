# Second-Hand module plan

## Quick audit

- Next.js 15.5.6 with the App Router (`app/`, route handlers under `app/api/`), React 19 and JavaScript/JSX.
- API handlers use `NextResponse.json({ success, ... })`, `getRequestUserId` from `lib/requestAuth.js`, `connectDB` from `config/db.js`, and domain helpers. There is no shared schema-validation package; validate explicitly in module helpers.
- Clerk handles sessions. Roles resolve through `authAdmin` / `getUserRole`; middleware protects `/admin` and `/seller`, while route handlers must still authorize every write.
- MongoDB uses Mongoose. Existing relevant models are `User`, `Category`, `Area`, `Product`, and `Order`. User notifications are embedded in `User`; Product is shop inventory and remains untouched.
- Cloudinary upload uses `lib/cloudinary.js` and server-side `validateUploadFile`. Browser compression dependency already exists.
- `notifyUsers` is the shared in-app/email/SMS helper; user notifications and unread UI already exist.
- Admin uses a shared shell in `app/admin/layout.jsx` and domain pages. New admin pages can follow its existing layout.
- Homepage is `components/MegaStoreHome.jsx`; the current uncommitted homepage update adds sell/nearby sections. Tailwind uses Wilwa orange, peach, white and navy styles.
- Inngest is the scheduled-job mechanism (`config/inngest.js`, `app/api/inngest/route.js`).
- User has phone and verification fields, but no OTP phone flow was found. Email uses `lib/email.js`. No analytics event tool was found. Test setup is limited to manual Node scripts; no general test runner is configured.

## Implementation plan

- Add separate listing, request, report, counter, and message-template Mongoose models plus domain config/validation/serialization/transition helpers.
- Add feature-flagged user and admin API routes, an image upload route using Cloudinary, and Inngest expiry/overdue jobs.
- Add discovery, detail, posting, account listing/request, and admin queue/moderation pages. Extend homepage and Navbar/admin navigation only behind the feature flag.
- Reuse Clerk auth, User, Area, Category, Cloudinary, `notifyUsers`, existing product image compression, Tailwind styles, and admin shell. Do not change Product, Order, cart, checkout, shop dashboard behavior.

## Risks and assumptions

- Branch creation may be unavailable if `.git` is read-only; if so, proceed in the current worktree and report the limitation. Never push or modify `main`.
- `SECOND_HAND_ENABLED` is strict opt-in (`true`); unset is disabled everywhere, satisfying production default-off.
- Listing categories reuse `Category` where available but use a module-local category key to avoid assuming legacy category values are ObjectIds.
- Location uses the curated `Area` tree; listing stores area/district labels and validated Area IDs to keep public rendering stable.
- No OTP exists. Require a phone number and `isVerified`/`verificationStatus === VERIFIED` for first listing; note the missing OTP setup.
- Interest requests permit multiple buyers per listing. Unique partial index is per buyer/listing/status, resolving the spec's intended duplicate protection.
- The in-memory rate limiter is per server process; it is used consistently with repository conventions, and this limitation will be recorded.
- Admin may see profile phone numbers in admin-only responses; public and participant serializers never expose them.
- Avoid inventing an analytics vendor; record analytics as deferred because no existing tool was found.
