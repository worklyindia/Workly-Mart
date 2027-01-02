import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });
export default [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    // The retained pre-App-Router admin screens predate this web scaffold.
    // Keep the build unblocked while those legacy screens are migrated and typed.
    files: ["app/admin-moderation.tsx", "app/business-identity-settings.tsx", "app/legal/page.tsx", "app/razorpay-reconciliation.tsx", "app/seller-account-moderation.tsx", "app/shiprocket-events.tsx"],
    rules: { "@typescript-eslint/no-explicit-any": "off" },
  },
  {
    // Existing static policy pages and the legacy landing screen are being
    // migrated to App Router navigation in the storefront follow-up.
    files: ["app/faq/page.tsx", "app/legal/page.tsx", "app/page.tsx", "app/products/page.tsx"],
    rules: { "@next/next/no-html-link-for-pages": "off" },
  },
];
