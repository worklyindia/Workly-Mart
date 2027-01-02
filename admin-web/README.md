# Workly Mart Web

Next.js App Router marketplace client for the existing Workly Mart / WORKLY FARM Supabase project. It uses the same Auth, PostgreSQL, RLS, Storage and Edge Functions as the Flutter application. It does not create a second backend.

## Local setup

1. Install Node.js 20.9 or newer.
2. Run `npm install` in `admin-web/`.
3. Copy `.env.example` to `.env.local`.
4. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the existing Supabase project values.
5. Run `npm run dev` and open http://localhost:3000.

Only the publishable/anon key belongs in browser configuration. Never put the Supabase service-role key in a `NEXT_PUBLIC_*` variable or commit secrets.

## Implemented in this branch

- Responsive marketplace homepage with live active categories and product catalogue search/filtering.
- Product detail pages with seller product photos, stock display and scheduled discount pricing.
- Supabase email/password sign-in and registration at `/auth`.
- Customer cart backed by `cart_items` and existing RLS policies.
- COD checkout: authenticated delivery quote from the existing `shiprocket-rate-quote` Edge Function, then order placement through the existing `place_order_from_cart_with_delivery` Supabase RPC. The deployed RPC validates quote ownership/expiry, quote-to-address/payment match, cart snapshot, stock and customer identity in a database transaction. The newer idempotency Edge Function/migration set in this branch is not yet deployed to the live project; do not claim duplicate-request idempotency until staging migration and function rollout are complete.
- Customer order history and order detail pages at `/orders`, including parcel tracking information and eligible return-request submission.
- Seller application, approved-seller product submission with product-image storage, listings, inventory and seller-wise fulfilment at `/seller`.
- Seller wallet ledger, bank account management and withdrawal requests at `/seller/wallet`.
- Admin seller/product moderation, recent orders and seller payout review at `/admin` and `/admin/withdrawals`.
- Web CI runs TypeScript validation, ESLint and a Next.js production build.
- Android CI runs Flutter analysis/tests and builds a signed APK when the repository signing secrets are configured. A separate macOS workflow validates an unsigned iOS release build; App Store/TestFlight distribution still needs Apple signing.

## Deliberately not enabled yet

- Razorpay online checkout is not enabled in the web UI. The existing live Supabase Razorpay Edge Function is active, but the latest repository's idempotency/reconciliation migrations are ahead of the live migration history. Verify and roll out those migrations and the matching Edge Function in staging before enabling online web payments.
- Production email templates, OAuth providers and auth redirect URLs must be configured and tested for the production domain.
- Carrier label creation, pickup, tracking webhooks, reverse pickup and refunds must be tested with the production-intended Shiprocket account.
- Flutter release artifacts must pass their current Android build and device testing; web CI does not verify Flutter.
- Hosting, DNS, production environment secrets, monitoring, backups and a tested rollback procedure remain deployment tasks.

## Security and deployment

- Keep Supabase RLS and server-side Edge Functions as the source of truth. Do not grant service-role access to the browser.
- Do not replay existing migrations on the live database. First compare the deployed migration history, apply only missing reviewed migrations to staging, then production using the project's normal migration process.
- Seller approval and admin actions require a trusted admin role set through the established secure process; users cannot self-promote.
- Deploy the Next.js app using the instructions in [DEPLOYMENT.md](./DEPLOYMENT.md).
- Do not enable Razorpay or advertise online payments until order creation, signature verification, webhook deduplication, late-payment reconciliation and refund tests pass in staging.
