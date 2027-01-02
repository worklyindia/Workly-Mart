"use client";
import Image from "next/image";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { effectiveDiscount, effectivePrice } from "@/lib/pricing";
import FavoriteButton from "../favorite-button";

type Product = {
  id: string;
  name: string;
  description: string | null;
  image_paths?: string[];
  price: number;
  discount_percent?: number | null;
  discount_starts_at?: string | null;
  discount_ends_at?: string | null;
  unit: string;
  available_quantity: number;
  category_id: string | null;
  created_at: string;
  categories?: { name: string } | null;
  seller_profiles_public?: { store_name: string } | null;
};

type Category = { id: string; name: string; slug: string };

function ProductsContent() {
  const params = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [category, setCategory] = useState(params.get("category") ?? "");
  const [sort, setSort] = useState("latest");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const supabase = createClient();
      const [categoryResult, productResult] = await Promise.all([
        supabase.from("categories").select("id,name,slug").eq("is_active", true).order("sort_order"),
        supabase
          .from("products")
          .select("id,name,description,price,discount_percent,discount_starts_at,discount_ends_at,unit,available_quantity,category_id,image_paths,created_at,categories(name),seller_profiles_public(store_name)")
          .eq("status", "active")
          .order("created_at", { ascending: false })
          .limit(100),
      ]);
      if (categoryResult.error) throw categoryResult.error;
      if (productResult.error) throw productResult.error;
      setCategories(categoryResult.data ?? []);
      setProducts((productResult.data ?? []) as unknown as Product[]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Products could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const visible = products.filter((product) => {
    const term = query.trim().toLowerCase();
    const matchesText = !term || [product.name, product.description, product.seller_profiles_public?.store_name, product.categories?.name]
      .join(" ").toLowerCase().includes(term);
    const selectedCategory = categories.find((item) => item.id === category || item.slug === category || item.name.toLowerCase() === category.toLowerCase());
    const price = effectivePrice(product);
    return matchesText && (!category || product.category_id === (selectedCategory?.id ?? category)) && (!minPrice || price >= Number(minPrice)) && (!maxPrice || price <= Number(maxPrice));
  });

  const sortedVisible = [...visible].sort((a, b) => sort === "price-low" ? effectivePrice(a) - effectivePrice(b) : sort === "price-high" ? effectivePrice(b) - effectivePrice(a) : sort === "discount" ? effectiveDiscount(b) - effectiveDiscount(a) : new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  return (
    <main className="catalog-page">
      <header className="catalog-header">
        <a href="/" className="catalog-brand">Workly Mart</a>
        <nav className="catalog-nav"><a href="/auth">Login</a><a href="/orders">Orders</a><a href="/wishlist">♡ Wishlist</a><a href="/cart">🛒 Cart</a></nav>
      </header>
      <section className="catalog-intro">
        <p className="catalog-eyebrow">WORKLY INDIA MARKETPLACE</p>
        <h1>Explore products</h1>
        <p>Discover active listings from approved Workly Mart sellers.</p>
      </section>
      <section className="catalog-tools" aria-label="Product filters">
        <label className="catalog-search">
          <span>Search products</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by product, category or seller" />
        </label>
        <label className="catalog-search">
          <span>Category</span>
          <select value={category} onChange={(event) => setCategory(event.target.value)}>
            <option value="">All categories</option>
            {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
        </label>
        <label className="catalog-search"><span>Sort by</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="latest">Newest first</option><option value="price-low">Price: Low to High</option><option value="price-high">Price: High to Low</option><option value="discount">Biggest discount</option></select></label>
        <label className="catalog-search"><span>Minimum price (₹)</span><input type="number" min="0" value={minPrice} onChange={(event) => setMinPrice(event.target.value)} placeholder="0"/></label>
        <label className="catalog-search"><span>Maximum price (₹)</span><input type="number" min="0" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)} placeholder="No limit"/></label>
      </section>
      {loading ? <p className="catalog-state">Loading products…</p> : error ? <p className="catalog-state catalog-error">{error}</p> : sortedVisible.length === 0 ? <p className="catalog-state">No active products match your search.</p> : (
        <section className="catalog-grid" aria-label="Products">
          {sortedVisible.map((product) => (
            <article className="catalog-card" key={product.id}>
              <div className="catalog-placeholder catalog-image-wrap">{product.image_paths?.[0]?<Image src={createClient().storage.from("product-images").getPublicUrl(product.image_paths[0]).data.publicUrl} alt={product.name} width={320} height={180} unoptimized className="market-product-image"/>:"WM"}<FavoriteButton productId={product.id} compact/></div>
              <p className="catalog-category">{product.categories?.name ?? "Marketplace"}</p>
              <h2>{product.name}</h2>
              <p className="catalog-seller">{product.seller_profiles_public?.store_name ?? "Verified seller"}</p>
              <p className="catalog-price">₹{effectivePrice(product).toLocaleString("en-IN")} <span>/ {product.unit}</span></p>{effectiveDiscount(product)>0&&<p className="catalog-old-price">₹{Number(product.price).toLocaleString("en-IN")} · {effectiveDiscount(product)}% off</p>}
              <p className="catalog-stock">{Number(product.available_quantity) > 0 ? "In stock" : "Currently unavailable"}</p>
              <a className="catalog-view" href={`/products/${product.id}`}>View product</a>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}

export default function ProductsPage(){return <Suspense fallback={<main className="catalog-page"><p className="catalog-state">Loading…</p></main>}><ProductsContent/></Suspense>;}
