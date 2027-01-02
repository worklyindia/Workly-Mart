# Workly Mart production deployment runbook

This repository change is not a production deployment. Use a staging environment first and keep the existing Supabase project as the backend.

## 1. Web hosting (Vercel)

1. Import `worklyindia/Workly-Mart` into Vercel.
2. Set the project root directory to `admin-web`.
3. Use the Next.js framework preset. Build command: `npm run build`; install command: `npm install`.
4. Add these environment variables for Preview and Production:
   - `NEXT_PUBLIC_SUPABASE_URL` — existing Workly Mart Supabase project URL.
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — that project's publishable/anon key.
5. Do not add `SUPABASE_SERVICE_ROLE_KEY` or Razorpay secret keys to Next.js public environment variables.
6. Deploy a Preview build first. Test the entire checklist below before promoting it to Production.
7. Add the production domain in Vercel, configure the DNS records Vercel supplies, and wait for HTTPS to become active.

## 1A. Supabase client variables for CI and hosting

The Android/iOS release workflows require these GitHub **Actions repository variables** (not secrets; both values are intended for client apps):
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`

Add them at GitHub repository Settings → Secrets and variables → Actions → Variables. The Android release job deliberately stops before packaging if either value is missing, so it cannot create an APK that silently has no backend connection.

For Vercel, add:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Set them for Preview and Production in Vercel Project → Settings → Environment Variables. Copy the exact URL and publishable key from the existing Workly Mart Supabase project. Never use a service-role key as a client value or expose it to the browser.

## 2. Supabase Auth and storage

1. In Supabase Authentication URL Configuration, set the production Site URL to the final HTTPS domain.
2. Add the production auth callback/redirect URLs used by the app. Keep localhost and staging callbacks only in their respective environments.
3. Confirm email/password sign-in, registration, email confirmation and password reset from the deployed domain.
4. Confirm the existing product image bucket and its read/write policies. Public product images may be readable by shoppers; uploads must remain limited to the authenticated approved seller/admin policy.
5. Verify every customer, seller and admin query using real test accounts. Never disable RLS to make a screen work.

## 3. Database migrations and Edge Functions

1. Confirm the exact migration history in the target Supabase project. Do not blindly replay this repository's migration files or run all SQL against production.
2. Apply missing, reviewed migrations to a separate staging project first. Take a database backup and review rollback/forward-fix steps before production.
3. Deploy the Edge Functions required by the app, including `place-order`, `shiprocket-rate-quote`, `razorpay-payments` and the relevant Shiprocket webhook/tracking functions.
4. Configure each function's secrets in Supabase Edge Function secrets from the function source and provider account. Never commit secrets. The order/payment functions require the Supabase URL, anon key and service-role key in the server runtime; Shiprocket and Razorpay functions also require their respective provider credentials and webhook secrets.
5. Verify function JWT settings and webhook routes. Carrier/payment webhooks must use provider signature verification and idempotent event handling.

## 4. External provider configuration

- **Shiprocket:** use sandbox/test credentials first where available; verify serviceability, rate quote expiry, COD eligibility, shipment creation, tracking callbacks, cancellation and reverse pickup. Confirm the pickup address and package dimensions/weights.
- **Razorpay:** web checkout remains disabled in this web app. Do not enable it until test-mode order creation, signature verification, captured/failed/late webhook events, duplicate events, reconciliation and refunds all pass. Keep test and live keys separate.
- **Email/OAuth:** configure provider credentials, verified sender/domain, redirect URLs and templates. Test confirmation and recovery emails.

## 5. Staging acceptance checklist

- [ ] Anonymous visitor can browse active products and categories, but cannot read private customer/seller records.
- [ ] Customer can register, sign in, sign out and recover an account.
- [ ] Customer can add/update/remove cart items; server validates current stock and price at order time.
- [ ] COD quote rejects invalid/unserviceable PIN codes and expired quotes; eligible COD order is created once.
- [ ] Customer can see only their own orders and permitted tracking/return information.
- [ ] Seller application is pending until trusted admin approval; unapproved sellers cannot publish products or fulfil orders.
- [ ] Approved seller can manage only their own products, inventory, fulfilments, wallet and bank details.
- [ ] Admin-only screens and payout actions reject non-admin users at the database/function layer, not just in the UI.
- [ ] Withdrawal requests cannot exceed available balance; paid withdrawals require a real transfer and recorded UTR.
- [ ] Webhook retries and duplicate events do not duplicate orders, wallet movements or refunds.
- [ ] Android/iOS builds are tested on real devices; push, deep links, camera/photo upload and payment flows are verified.
- [ ] Monitoring, error alerts, scheduled reconciliation, database backups and restore procedure are tested.

## 6. Release

Promote the tested Preview build only after staging acceptance. Record the deployed Git commit, database migration versions, Edge Function versions and provider configuration owner. Keep a rollback plan for the web deployment and a forward-fix plan for database changes.
