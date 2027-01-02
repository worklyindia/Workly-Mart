# Workly Mart Web

Next.js App Router marketplace client for the existing Workly Mart / WORKLY FARM Supabase project. It uses the same Auth, PostgreSQL, RLS and Edge Functions as the Flutter application; it does not create a second backend.

## Local setup

1. Install Node.js 20.9 or newer.
2. Run `npm install` in `admin-web/`.
3. Copy `.env.example` to `.env.local`.
4. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the existing Supabase project values.
5. Run `npm run dev` and open http://localhost:3000.

Only the publishable/anon key belongs in browser configuration. Never put the Supabase service-role key in a `NEXT_PUBLIC_*` variable or commit secrets.

## Implemented in this branch

- Responsive marketplace landing page and active product catalogue with text/category filtering.
- Product detail pages, seller-uploaded product photos, scheduled discount display and customer cart backed by `cart_items` RLS.
- Supabase email/password sign-in and registration at `/auth`.
- Checkout for eligible Cash on Delivery orders: obtains a live Shiprocket quote using `shiprocket-rate-quote`, then submits through the authenticated, idempotent `place-order` Edge Function. Stock, quote expiry, cart snapshot, customer identity and COD restrictions remain enforced by the existing database/Edge Function.
- Customer order history and order detail pages at `/orders`, with Shiprocket tracking timeline and return-request submission where eligible.
- Seller application, approved-seller product submission with public product-image storage, product listing and per-seller fulfilment status updates at `/seller`.
- Seller wallet ledger, bank details and withdrawal requests at `/seller/wallet`; admin payout review with UTR capture at `/admin/withdrawals`.
- Role-checked admin dashboard at `/admin` for seller application and product moderation plus recent orders.
- CI type-check and production build workflow.

## Not yet production-complete

- Razorpay web checkout is intentionally disabled in this web UI. The existing payment webhook/refund/reconciliation code is not, by itself, a complete browser order-creation and signature-verification checkout flow.
- Customer order detail, parcel tracking UI, returns/support UI, seller wallet/payout UI, admin settlement/reporting controls and advanced product media uploads are not yet complete in the web app.
- Flutter app feature parity and device testing must be completed separately.
- Configure and verify Supabase Auth redirect URLs, Edge Function deployment/secrets, Shiprocket credentials, Razorpay credentials, production domain, monitoring and backups before launch.
- Run end-to-end tests against a staging Supabase project and real sandbox carrier/payment credentials. The repository CI build does not prove external credentials or live integrations work.

## Security and deployment notes

- Keep existing Supabase RLS and Edge Functions as the source of truth. Do not grant service-role access to the browser.
- Do not replay existing migrations on the live database. Apply only reviewed, missing migrations using the project's normal migration process.
- Seller approval and admin actions require a trusted admin role set through the established secure process; users cannot self-promote.
- The current web checkout offers COD only. Do not enable Razorpay until an authenticated, idempotent payment-order creation endpoint and client signature verification are implemented and tested.
