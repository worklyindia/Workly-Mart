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
- COD checkout: authenticated delivery quote from `shiprocket-rate-quote`, then order placement through the idempotent `place-order` Edge Function. Stock, quote expiry, cart snapshot, customer identity and COD eligibility are checked server-side.
- Customer order history and order detail pages at `/orders`, including parcel tracking information and eligible return-request submission.
- Seller application, approved-seller product submission with product-image storage, listings, inventory and seller-wise fulfilment at `/seller`.
- Seller wallet ledger, bank account management and withdrawal requests at `/seller/wallet`.
- Admin seller/product moderation, recent orders and seller payout review at `/admin` and `/admin/withdrawals`.
- Web CI runs TypeScript validation, ESLint and a Next.js production build.
- Android CI runs Flutter analysis/tests and builds a signed APK when the repository signing secrets are configured. A separate macOS workflow validates an unsigned iOS release build; App Store/TestFlight distribution still needs Apple signing.

## Deliberately not enabled yet

- Razorpay online checkout is not enabled in the web UI. The repository contains payment Edge Function and reconciliation code, but the full browser-to-provider flow must be verified against the exact deployed migration/function versions and Razorpay test credentials before accepting payments.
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
