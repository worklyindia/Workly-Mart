# Workly Mart Web

Next.js App Router foundation for the Workly Mart marketplace website. This app is intended to share the existing WORKLY FARM Supabase project with the Flutter client.

## Local setup

1. Install Node.js 20.9 or newer.
2. Run `npm install` in this directory.
3. Copy `.env.example` to `.env.local`.
4. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` to the existing project values.
5. Run `npm run dev` and open http://localhost:3000.

Only the public/publishable key belongs in browser configuration. Never add a Supabase service-role key to a `NEXT_PUBLIC_*` variable or commit secrets.

## Implementation status

This is the web application scaffold and responsive storefront shell, not a finished marketplace. Product queries, authentication, cart/checkout, seller portal and admin portal must be connected to the audited existing schema and its RLS policies before use. Do not invent table names or bypass RLS. Existing files under `app/` are retained for integration after their imports and authorization are audited.
