"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { effectiveDiscount, effectivePrice } from "@/lib/pricing";
import FavoriteButton from "../favorite-button";

type Saved = { product_id: string; products: { id: string; name: string; price: number; unit: string; available_quantity: number; image_paths: string[]; discount_percent: number | null; discount_starts_at: string | null; discount_ends_at: string | null; seller_profiles_public?: { store_name: string } | null } | null };

export default function WishlistPage() {
  const router = useRouter();
  const [items, setItems] = useState<Saved[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const load = useCallback(async () => {
    try {
      const db = createClient();
      const { data: { user } } = await db.auth.getUser();
      if (!user) { router.replace("/auth"); return; }
      const { data, error } = await db.from("product_favorites").select("product_id,products(id,name,price,unit,available_quantity,image_paths,discount_percent,discount_starts_at,discount_ends_at,seller_profiles_public(store_name))").eq("user_id", user.id).order("created_at", { ascending: false });
      if (error) throw error;
      setItems((data ?? []) as unknown as Saved[]);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Wishlist could not be loaded."); }
    finally { setLoading(false); }
  }, [router]);
  useEffect(() => { void load(); }, [load]);
  return <main className="catalog-page"><header className="catalog-header"><Link href="/" className="catalog-brand">Workly Mart</Link><nav className="catalog-nav"><Link href="/products">Shop</Link><Link href="/orders">Orders</Link><Link href="/cart">Cart</Link></nav></header><section className="catalog-intro"><p className="catalog-eyebrow">SAVED FOR LATER</p><h1>My wishlist</h1><p>Your favourite products, all in one place.</p></section>{loading ? <p className="catalog-state">Loading wishlist…</p> : message ? <p className="catalog-state catalog-error">{message}</p> : items.filter(item => item.products).length === 0 ? <p className="catalog-state">Your wishlist is empty. <Link href="/products">Explore products</Link></p> : <section className="catalog-grid">{items.filter(item => item.products).map(item => { const p = item.products!; const db = createClient(); const url = p.image_paths?.[0] ? db.storage.from("product-images").getPublicUrl(p.image_paths[0]).data.publicUrl : null; return <article className="catalog-card wishlist-card" key={item.product_id}><div className="catalog-placeholder">{url ? <Image src={url} alt={p.name} width={320} height={180} unoptimized className="market-product-image"/> : "WM"}</div><p className="catalog-category">{p.seller_profiles_public?.store_name ?? "Workly Mart seller"}</p><h2>{p.name}</h2><p className="catalog-price">₹{effectivePrice(p).toLocaleString("en-IN")} <span>/ {p.unit}</span></p>{effectiveDiscount(p)>0&&<p className="catalog-old-price">₹{Number(p.price).toLocaleString("en-IN")} · {effectiveDiscount(p)}% off</p>}<div className="wishlist-actions"><Link className="catalog-view" href={"/products/"+p.id}>View product</Link><FavoriteButton productId={p.id} compact/></div></article>; })}</section>}</main>;
}
