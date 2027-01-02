"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function FavoriteButton({ productId, compact = false }: { productId: string; compact?: boolean }) {
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const db = createClient();
        const { data: { user } } = await db.auth.getUser();
        if (!user) return;
        const { data, error } = await db.from("product_favorites").select("product_id").eq("user_id", user.id).eq("product_id", productId).maybeSingle();
        if (error) throw error;
        if (alive) setSaved(Boolean(data));
      } catch { /* The control remains usable; RLS is authoritative on writes. */ }
      finally { if (alive) setReady(true); }
    })();
    return () => { alive = false; };
  }, [productId]);

  async function toggle() {
    if (busy) return;
    setBusy(true);
    try {
      const db = createClient();
      const { data: { user } } = await db.auth.getUser();
      if (!user) { router.push("/auth"); return; }
      if (saved) {
        const { error } = await db.from("product_favorites").delete().eq("user_id", user.id).eq("product_id", productId);
        if (error) throw error;
        setSaved(false);
      } else {
        const { error } = await db.from("product_favorites").insert({ user_id: user.id, product_id: productId });
        if (error) throw error;
        setSaved(true);
      }
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "Wishlist could not be updated.");
    } finally { setBusy(false); }
  }

  return <button type="button" className={compact ? "favorite-toggle favorite-compact" : "favorite-toggle"} onClick={() => void toggle()} disabled={busy} aria-label={saved ? "Remove from wishlist" : "Add to wishlist"} aria-pressed={saved} title={saved ? "Saved to wishlist" : "Add to wishlist"}>{saved ? "♥" : "♡"}{!compact && <span>{ready ? (saved ? "Saved" : "Wishlist") : "…"}</span>}</button>;
}
