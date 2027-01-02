# Marketplace UI consolidation plan

## Decision
Keep the existing Workly Mart Supabase project (Postgres, Auth, RLS, Storage, Realtime and Edge Functions). Replace presentation layers only after each replacement has been ported and tested. Do not reset, rename, or recreate production tables, buckets, policies, users, orders, or payment functions.

## Target applications
- `admin-web/`: Next.js customer storefront, seller workspace and browser admin console.
- `lib/` (Flutter): customer Android application. Keep current Supabase initialization and repository access; port the desired Flutter screens into this app rather than introducing the sample app's separate Express/MongoDB server.
- `supabase/`: existing backend remains authoritative and shared by web and Flutter.

## Reference projects and reuse constraints
1. `jigar-sable/flipkart-mern`: MIT-licensed. It can be studied and selectively reused with the MIT copyright and license notice preserved. Its Express/MongoDB backend is not to be installed; Workly's Supabase backend remains authoritative.
2. `santhoshflutterdev/flipkart-clone`: no license file was present when inspected. Do not copy its source files or assets. Reimplement desired screen patterns independently.
3. `Abdalla-Elsaied/CST-ptoject`: repository describes itself as frontend-only and no license file was present when inspected. Do not copy its source files or assets. Reimplement Customer/Seller/Admin workflows independently.

## Required UI surfaces
### Customer web
Home, category browse, search/filter/sort, product details, gallery, variants, ratings/reviews, wishlist, cart, address selection, checkout, order history/detail/tracking, profile and support.

### Seller web
Seller application/onboarding, store profile, dashboard/analytics, product CRUD, image/media upload, inventory, pricing/discounts, order fulfilment, returns, reviews, wallet, payouts and notifications.

### Admin web
Overview, customer management, seller application approvals/suspension, product/category moderation, orders, payments/refunds, returns, commissions, promotions, payout approvals, audit/activity and settings.

### Flutter customer app
Splash/onboarding, auth, home, category/search, product list/detail, wishlist, cart, address/checkout, order history/detail/tracking, profile and notifications. Admin and seller tools remain role-gated web surfaces unless separately scoped for mobile.

## Supabase integration rules
- Use the existing browser client in `admin-web/lib/supabase/client.ts` and existing Flutter `Supabase.initialize` configuration.
- Read and write through existing tables, views, RPCs, Storage buckets and Edge Functions only after checking their actual migration definitions.
- Never put the service-role key in browser/mobile code.
- Never trust a client-supplied role, price, stock, payment state, seller ID, commission, or refund amount. Enforce authorization and business invariants with RLS and server-side functions.
- Do not introduce MongoDB, a second auth system, demo seed data, or localStorage as the source of truth.
- Preserve current Supabase migrations and production data. New schema changes must be additive migrations with rollback notes.

## Safe replacement sequence
1. Inventory current routes, widgets, migrations, RLS policies, buckets and Edge Functions.
2. Map every screen action to the existing Supabase schema; document any schema gaps.
3. Port customer web UI and wire it to real Supabase data.
4. Port seller and admin UI with server-enforced role checks.
5. Port Flutter customer screens while retaining the current Supabase client and workflows.
6. Run TypeScript/Next build, Flutter analyze/tests, RLS/security checks and end-to-end customer/seller/admin flows.
7. Only then remove superseded UI files in this feature branch and open a review PR. Never delete production data or Supabase backend assets as part of UI replacement.

## Current status

### Implemented on the feature branch
- Customer web storefront, product catalogue filters/sorting, product detail, cart image presentation and wishlist.
- Customer account page with profile editing, saved delivery addresses and recent orders.
- Public seller storefront on web and Flutter, linked from product details. Seller follow is intentionally omitted because the production migration history removes the `seller_follows` table and RPC.
- Product reviews on web and Flutter now require a delivered order item and write the exact `order_item_id` required by the existing Supabase review policy.
- Seller and admin dashboard visual refinements, including seller inventory/order KPIs and admin returns/payment/customer KPIs.
- Role-aware portal and links between the customer, seller and admin workspaces.
- Existing Supabase project, schema, RLS, Storage, Edge Functions, payments and production data remain the source of truth.

### Verification still required
- Current-head Website TypeScript, lint and Next build; Android Flutter analyze, tests and release APK build; iOS build.
- Browser/mobile screen-by-screen visual acceptance against the agreed reference and real-device responsive checks.
- Authenticated E2E flows for customer checkout/order lifecycle, seller product/order fulfilment, admin moderation/refunds, reviews, seller follows, address book and payment/shipping callbacks.
- Staging verification with test accounts and Razorpay/Shiprocket sandbox callbacks. Do not perform test transactions against production.
- Preview deployment smoke test, followed by a separately approved production rollout and post-deploy health check.

The current production Vercel deployment is still the existing `main` deployment; this feature branch has not been promoted. The feature branch and draft PR remain separate from `main`. This is incremental implementation, not a claim that the full Flipkart-style replacement is complete or production verified.
