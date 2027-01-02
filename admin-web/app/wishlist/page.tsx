"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { effectiveDiscount, effectivePrice } from "@/lib/pricing";

type SavedProduct = {
  product_id: string;
  products: {
    id: string;
    name: string;
    price: number;
    unit: string;
    available_quantity: number;
    image_paths: string[] | null;
    discount_percent: number | null;
    discount_starts_at: string | null;
    discount_ends_at: string | null;
    categories: { name: string } | null;
    seller_profiles_public: { store_name: string } | null;
  } | null;
};

export default function WishlistPage() {
  const router = useRouter();
  const [items, setItems] = useState<SavedProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const db = createClient();
      const { data: { user }, error: authError } = await db.auth.getUser();
      if (authError) throw authError;
      if (!user) {
        router.replace("/auth?next=/wishlist");
        return;
      }
      const { data, error } = await db.from("product_favorites")
        .select("product_id,products(id,name,price,unit,available_quantity,image_paths,discount_percent,discount_starts_at,discount_ends_at,categories(name),seller_profiles_public(store_name))")
        .eq("user_id", user.id).order("created_at", { ascending: false });
      if (error) throw error;
      setItems((data ?? []) as unknown as SavedProduct[]);
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Wishlist could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => { void load(); }, [load]);

  async function remove(productId: string) {
    setBusy(productId);
    setMessage("");
    try {
      const db = createClient();
      const { data: { user } } = await db.auth.getUser();
      if (!user) throw new Error("Please sign in again.");
      const { error } = await db.from("product_favorites")
        .delete().eq("user_id", user.id).eq("product_id", productId);
      if (error) throw error;
      await load();
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Could not remove saved product.");
    } finally {
      setBusy("");
    }
  }

  return (
    <main className="catalog-page">
      <header className="catalog-header">
        <Link href="/" className="catalog-brand">Workly Mart</Link>
        <nav className="catalog-nav"><Link href="/products">Shop</Link><Link href="/cart">Cart</Link></nav>
      </header>
      <section className="catalog-intro">
        <p className="catalog-eyebrow">YOUR SAVED ITEMS</p>
        <h1>Wishlist</h1>
        <p>Products you have saved for later.</p>
      </section>
      {loading ? <p className="catalog-state">Loading wishlist…</p> :
        items.length === 0 ? <p className="catalog-state">Your wishlist is empty. <Link href="/products">Explore products</Link></p> :
        <section className="catalog-grid" aria-label="Saved products">
          {items.filter(item => item.products).map(item => {
            const product = item.products!;
            const imagePath = product.image_paths?.[0];
            const imageUrl = imagePath ? createClient().storage.from("product-images").getPublicUrl(imagePath).data.publicUrl : null;
            const discount = effectiveDiscount(product);
            return (
              <article className="catalog-card" key={item.product_id}>
                <div className="catalog-placeholder">
                  {imageUrl ? <Image src={imageUrl} alt={product.name} width={320} height={180} unoptimized className="market-product-image" /> : "WM"}
                </div>
                <p className="catalog-category">{product.categories?.name ?? "Marketplace"}</p>
                <h2>{product.name}</h2>
                <p className="catalog-seller">{product.seller_profiles_public?.store_name ?? "Verified seller"}</p>
                <p className="catalog-price">₹{effectivePrice(product).toLocaleString("en-IN")} <span>/ {product.unit}</span></p>
                {discount > 0 && <p className="catalog-old-price">₹{Number(product.price).toLocaleString("en-IN")} · {discount}% off</p>}
                <Link className="catalog-view" href={"/products/" + product.id}>View product</Link>
                <button className="catalog-secondary wishlist-remove" type="button" disabled={busy === product.id} onClick={() => void remove(product.id)}>
                  {busy === product.id ? "Removing…" : "Remove from wishlist"}
                </button>
              </article>
            );
          })}
        </section>}
      {message && <p className="catalog-state catalog-error" role="status">{message}</p>}
    </main>
  );
}
