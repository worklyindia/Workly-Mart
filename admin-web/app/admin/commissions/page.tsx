"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Seller = { id: string; store_name: string };
type Rule = { id: string; seller_id: string | null; commission_percent: number; is_active: boolean; starts_at: string; ends_at: string | null };
type Entry = { id: string; order_id: string; seller_id: string; quantity: number; unit_price: number; commission_percent: number; commission_amount: number; seller_amount: number; status: string; created_at: string };

export default function AdminCommissionsPage() {
  const router = useRouter();
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [rules, setRules] = useState<Rule[]>([]);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [sellerId, setSellerId] = useState("");
  const [percent, setPercent] = useState("10");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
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
      const [sellerResult, ruleResult, ledgerResult] = await Promise.all([
        db.from("seller_profiles").select("id,store_name").order("store_name").limit(500),
        db.from("marketplace_commission_rules").select("id,seller_id,commission_percent,is_active,starts_at,ends_at").order("created_at", { ascending: false }).limit(200),
        db.from("marketplace_commission_ledger").select("id,order_id,seller_id,quantity,unit_price,commission_percent,commission_amount,seller_amount,status,created_at").order("created_at", { ascending: false }).limit(300),
      ]);
      if (sellerResult.error) throw sellerResult.error;
      if (ruleResult.error) throw ruleResult.error;
      if (ledgerResult.error) throw ledgerResult.error;
      setSellers((sellerResult.data ?? []) as Seller[]);
      setRules((ruleResult.data ?? []) as Rule[]);
      setEntries((ledgerResult.data ?? []) as Entry[]);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Commission data could not be loaded. Apply the staged commission migration to staging first.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => { void load(); }, [load]);

  async function addRule() {
    const rate = Number(percent);
    if (!Number.isFinite(rate) || rate < 0 || rate > 50) { setMessage("Commission must be between 0% and 50%."); return; }
    setBusy(true); setMessage("");
    try {
      const db = createClient();
      const { data: { user } } = await db.auth.getUser();
      const { error } = await db.from("marketplace_commission_rules").insert({
        seller_id: sellerId || null, category_id: null, commission_percent: rate, is_active: true, created_by: user?.id ?? null,
      });
      if (error) throw error;
      await load();
      setMessage("Commission rule added. It applies to new order items from now on.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Commission rule could not be saved.");
    } finally { setBusy(false); }
  }

  async function toggleRule(rule: Rule) {
    setBusy(true); setMessage("");
    try {
      const db = createClient();
      const { error } = await db.from("marketplace_commission_rules").update({ is_active: !rule.is_active }).eq("id", rule.id);
      if (error) throw error;
      await load();
      setMessage("Commission rule updated.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Rule update failed.");
    } finally { setBusy(false); }
  }

  const sellerName = (id: string) => sellers.find(s => s.id === id)?.store_name ?? id.slice(0, 8);
  const totalCommission = entries.reduce((sum, e) => sum + Number(e.commission_amount), 0);

  return <main className="catalog-page">
    <header className="catalog-header"><Link href="/" className="catalog-brand">Workly Mart</Link><nav className="catalog-nav"><Link href="/admin">Admin dashboard</Link><Link href="/admin/promotions">Promotions</Link><Link href="/admin/withdrawals">Seller payouts</Link></nav></header>
    <section className="catalog-intro"><p className="catalog-eyebrow">WORKLY MART FINANCE</p><h1>Seller commissions</h1><p>Set marketplace commission rates and review order-item commission snapshots. New rules affect new orders only.</p></section>
    {loading ? <p className="catalog-state">Loading commission records…</p> : <>
      <section className="admin-metrics"><article><span>Ledger entries loaded</span><strong>{entries.length}</strong></article><article><span>Commission total in loaded entries</span><strong>₹{totalCommission.toLocaleString("en-IN",{maximumFractionDigits:2})}</strong></article><article><span>Active rules</span><strong>{rules.filter(r=>r.is_active).length}</strong></article></section>
      <section className="seller-section"><h2>Add commission rule</h2><div className="seller-product-form">
        <label className="catalog-search">Applies to seller<select value={sellerId} onChange={e=>setSellerId(e.target.value)}><option value="">All sellers (global default)</option>{sellers.map(s=><option key={s.id} value={s.id}>{s.store_name}</option>)}</select></label>
        <label className="catalog-search">Commission (%)<input type="number" min="0" max="50" step="0.5" value={percent} onChange={e=>setPercent(e.target.value)}/></label>
        <button className="catalog-view" disabled={busy} onClick={()=>void addRule()}>{busy?"Saving…":"Add rule"}</button>
      </div><p className="catalog-seller">Seller-specific rules override the global default. Existing order snapshots are not recalculated.</p></section>
      <section className="seller-section"><h2>Commission rules</h2>{rules.length===0?<p className="catalog-state">No commission rules configured yet.</p>:<div className="seller-product-list">{rules.map(r=><article className="admin-review-card" key={r.id}><div><strong>{r.seller_id?sellerName(r.seller_id):"All sellers — global default"}</strong><p className="catalog-seller">{Number(r.commission_percent)}% · Starts {new Date(r.starts_at).toLocaleString("en-IN")} {r.ends_at?"· Ends "+new Date(r.ends_at).toLocaleString("en-IN"):"· No end date"}</p></div><button className="catalog-view" disabled={busy} onClick={()=>void toggleRule(r)}>{r.is_active?"Deactivate":"Activate"}</button></article>)}</div>}</section>
      <section className="seller-section"><h2>Commission ledger</h2>{entries.length===0?<p className="catalog-state">No commission entries yet. New order items are recorded after the migration is applied.</p>:<div className="seller-product-list">{entries.map(e=><article className="admin-review-card" key={e.id}><div><strong>{sellerName(e.seller_id)} · Order #{e.order_id.slice(0,8).toUpperCase()}</strong><p className="catalog-seller">{Number(e.quantity)} × ₹{Number(e.unit_price).toFixed(2)} · {Number(e.commission_percent)}% · {new Date(e.created_at).toLocaleString("en-IN")}</p></div><div><strong>₹{Number(e.commission_amount).toFixed(2)} commission</strong><p className="catalog-seller">Seller share ₹{Number(e.seller_amount).toFixed(2)} · {e.status}</p></div></article>)}</div>}</section>
    </>}
    {message&&<p className="catalog-state" role="status">{message}</p>}
  </main>;
}
