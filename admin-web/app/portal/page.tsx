"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type PortalState = {
  email: string;
  role: string;
  sellerStatus: string | null;
};

const destinations = [
  { href: "/products", title: "Browse marketplace", detail: "Discover products, search categories and compare listings.", roles: ["customer", "seller", "admin"] },
  { href: "/cart", title: "Shopping cart", detail: "Review items and continue to checkout.", roles: ["customer", "seller", "admin"] },
  { href: "/wishlist", title: "Wishlist", detail: "Keep products saved for your next visit.", roles: ["customer", "seller", "admin"] },
  { href: "/orders", title: "My orders", detail: "Review purchases, delivery progress and order details.", roles: ["customer", "seller", "admin"] },
  { href: "/seller", title: "Seller workspace", detail: "Apply to sell or manage products, stock and fulfilment.", roles: ["customer", "seller", "admin"] },
  { href: "/seller/wallet", title: "Seller wallet", detail: "View seller balance, settlement and payout activity.", roles: ["seller", "admin"] },
  { href: "/admin", title: "Admin control center", detail: "Moderate sellers and listings and review marketplace operations.", roles: ["admin"] },
  { href: "/admin/commissions", title: "Commission settings", detail: "Review marketplace commission configuration.", roles: ["admin"] },
  { href: "/admin/promotions", title: "Promotions", detail: "Manage marketplace promotional campaigns.", roles: ["admin"] },
  { href: "/admin/withdrawals", title: "Seller payouts", detail: "Review seller withdrawal requests.", roles: ["admin"] },
];

export default function PortalPage() {
  const router = useRouter();
  const [state, setState] = useState<PortalState | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const db = createClient();
        const { data: { user }, error: authError } = await db.auth.getUser();
        if (authError) throw authError;
        if (!user) {
          router.replace("/auth?next=/portal");
          return;
        }
        const { data: profile, error: profileError } = await db
          .from("profiles").select("role").eq("id", user.id).maybeSingle();
        if (profileError) throw profileError;
        const isAdmin = profile?.role === "admin";
        const { data: seller, error: sellerError } = await db
          .from("seller_profiles")
          .select("verification_status,is_suspended")
          .eq("user_id", user.id).maybeSingle();
        if (sellerError) throw sellerError;
        // Admin permissions take precedence when an administrator also owns a seller account.
        const role = isAdmin
          ? "admin"
          : seller?.verification_status === "approved" && seller?.is_suspended !== true
            ? "seller"
            : "customer";
        if (active) setState({
          email: user.email ?? "Signed-in account",
          role,
          sellerStatus: seller?.is_suspended ? "Seller access is suspended" : seller?.verification_status ?? null,
        });
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "Your workspace could not be loaded.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [router]);

  async function signOut() {
    const db = createClient();
    const { error: signOutError } = await db.auth.signOut();
    if (signOutError) { setError(signOutError.message); return; }
    router.replace("/");
    router.refresh();
  }

  const role = state?.role ?? "customer";
  const visible = destinations.filter(item => item.roles.includes(role));
  return (
    <main className="catalog-page">
      <header className="catalog-header">
        <Link href="/" className="catalog-brand">Workly Mart</Link>
        <nav className="catalog-nav"><Link href="/">Storefront</Link><Link href="/products">Products</Link></nav>
      </header>
      <section className="catalog-intro">
        <p className="catalog-eyebrow">YOUR WORKLY MART</p>
        <h1>Account workspace</h1>
        <p>One account for shopping and your marketplace workspace.</p>
      </section>
      {loading ? <p className="catalog-state">Loading your account…</p> : error ? <p className="catalog-state catalog-error" role="alert">{error}</p> : state ? <>
        <section className="seller-overview">
          <div><p className="catalog-eyebrow">SIGNED IN</p><h2>{state.email}</h2><p className="catalog-seller">Workspace: {role === "admin" ? "Administrator" : role === "seller" ? "Approved seller" : "Customer"}</p>
          {state.sellerStatus && <p className="catalog-seller">Seller application: {state.sellerStatus.replaceAll("_", " ")}</p>}</div>
          <button className="catalog-secondary" type="button" onClick={() => void signOut()}>Sign out</button>
        </section>
        <section className="seller-section">
          <h2>Quick access</h2>
          <div className="portal-grid">
            {visible.map(item => <Link className="portal-card" href={item.href} key={item.href}><strong>{item.title}</strong><span>{item.detail}</span><em>Open workspace →</em></Link>)}
          </div>
        </section>
      </> : null}
    </main>
  );
}
