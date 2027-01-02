"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type PromotionProduct = {
  id: string;
  name: string;
  price: number;
  discount_percent: number | null;
  discount_starts_at: string | null;
  discount_ends_at: string | null;
  seller_profiles_public?: { store_name: string } | null;
};

type Draft = { percent: string; startsAt: string; endsAt: string };

function toLocalInput(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

export default function AdminPromotionsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<PromotionProduct[]>([]);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const db = createClient();
      const { data: { user }, error: authError } = await db.auth.getUser();
      if (authError || !user) { router.replace("/auth"); return; }
      const { data: profile, error: profileError } = await db.from("profiles").select("role").eq("id", user.id).maybeSingle();
      if (profileError) throw profileError;
      if (profile?.role !== "admin") { setMessage("Admin access required."); return; }
      const { data, error } = await db.from("products")
        .select("id,name,price,discount_percent,discount_starts_at,discount_ends_at,seller_profiles_public(store_name)")
        .eq("status", "active").order("created_at", { ascending: false }).limit(200);
      if (error) throw error;
      const rows = (data ?? []) as unknown as PromotionProduct[];
      setProducts(rows);
      setDrafts(Object.fromEntries(rows.map((p) => [p.id, {
        percent: String(p.discount_percent ?? 0),
        startsAt: toLocalInput(p.discount_starts_at),
        endsAt: toLocalInput(p.discount_ends_at),
      }])));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Promotions could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => { void load(); }, [load]);

  function updateDraft(id: string, field: keyof Draft, value: string) {
    setDrafts((current) => ({ ...current, [id]: { ...current[id], [field]: value } }));
  }

  async function save(product: PromotionProduct) {
    const draft = drafts[product.id];
    const percent = Number(draft?.percent);
    if (!Number.isFinite(percent) || percent < 0 || percent > 90) {
      setMessage("Discount must be between 0% and 90%.");
      return;
    }
    if (percent > 0 && (!draft.startsAt || !draft.endsAt || new Date(draft.endsAt) <= new Date(draft.startsAt))) {
      setMessage("Set a valid promotion start and end time.");
      return;
    }
    setBusy(product.id);
    setMessage("");
    try {
      const db = createClient();
      const { error } = await db.from("products").update({
        discount_percent: percent,
        discount_starts_at: percent > 0 ? new Date(draft.startsAt).toISOString() : null,
        discount_ends_at: percent > 0 ? new Date(draft.endsAt).toISOString() : null,
      }).eq("id", product.id);
      if (error) throw error;
      await load();
      setMessage("Promotion saved for " + product.name + ".");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Promotion could not be saved.");
    } finally {
      setBusy("");
    }
  }

  return (
    <main className="catalog-page">
      <header className="catalog-header">
        <Link href="/" className="catalog-brand">Workly Mart</Link>
        <nav className="catalog-nav">
          <Link href="/admin">Admin dashboard</Link>
          <Link href="/admin/withdrawals">Seller payouts</Link>
          <Link href="/products">Storefront</Link>
        </nav>
      </header>
      <section className="catalog-intro">
        <p className="catalog-eyebrow">WORKLY MART CAMPAIGNS</p>
        <h1>Promotions &amp; scheduled deals</h1>
        <p>Schedule or end product discounts for active marketplace listings. Prices update through the existing checkout pricing rules.</p>
      </section>
      {loading ? <p className="catalog-state">Loading active listings…</p> : products.length === 0 ? <p className="catalog-state">{message || "No active products found."}</p> : (
        <section className="seller-product-list">
          {products.map((product) => {
            const draft = drafts[product.id] ?? { percent: "0", startsAt: "", endsAt: "" };
            const active = Number(product.discount_percent ?? 0) > 0
              && (!product.discount_starts_at || new Date(product.discount_starts_at).getTime() <= Date.now())
              && (!product.discount_ends_at || new Date(product.discount_ends_at).getTime() >= Date.now());
            return (
              <article className="admin-review-card" key={product.id}>
                <div>
                  <strong>{product.name}</strong>
                  <p className="catalog-seller">{product.seller_profiles_public?.store_name ?? "Marketplace seller"} · Base price ₹{Number(product.price).toLocaleString("en-IN")}</p>
                  <p className="catalog-seller">Current discount: {Number(product.discount_percent ?? 0)}% · {active ? "Live now" : "Scheduled / inactive"}</p>
                </div>
                <div className="seller-product-form">
                  <label className="catalog-search">Discount (%)
                    <input type="number" min="0" max="90" step="0.5" value={draft.percent} onChange={(e) => updateDraft(product.id, "percent", e.target.value)} />
                  </label>
                  <div className="checkout-two">
                    <label className="catalog-search">Starts at
                      <input type="datetime-local" value={draft.startsAt} disabled={Number(draft.percent) === 0} onChange={(e) => updateDraft(product.id, "startsAt", e.target.value)} />
                    </label>
                    <label className="catalog-search">Ends at
                      <input type="datetime-local" value={draft.endsAt} disabled={Number(draft.percent) === 0} onChange={(e) => updateDraft(product.id, "endsAt", e.target.value)} />
                    </label>
                  </div>
                  <button className="catalog-view" disabled={busy === product.id} onClick={() => void save(product)}>
                    {busy === product.id ? "Saving…" : "Save promotion"}
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}
      {message && <p className="catalog-state" role="status">{message}</p>}
    </main>
  );
}
