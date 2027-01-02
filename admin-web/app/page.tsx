const categories = [
  "Electronics",
  "Fashion",
  "Home & Kitchen",
  "Beauty",
  "Grocery",
  "Agriculture",
];

export default function HomePage() {
  return (
    <main>
      <header style={{ background: "#176b3a", color: "white" }}>
        <div style={{ maxWidth: 1180, margin: "auto", padding: "18px 22px", display: "flex", alignItems: "center", gap: 24, flexWrap: "wrap" }}>
          <a href="/" style={{ fontSize: 24, fontWeight: 800 }}>Workly Mart</a>
          <form action="/products" style={{ flex: "1 1 320px", display: "flex", gap: 8 }}>
            <input name="q" placeholder="Search products, brands and more" aria-label="Search products" style={{ width: "100%", border: 0, borderRadius: 7, padding: "12px 14px" }} />
            <button style={{ border: 0, borderRadius: 7, padding: "0 18px", fontWeight: 700 }}>Search</button>
          </form>
          <nav aria-label="Main navigation" style={{ display: "flex", gap: 18, fontWeight: 700 }}>
            <a href="/auth">Account</a><a href="/orders">Orders</a><a href="/cart">Cart</a><a href="/seller">Sell</a><a href="/admin">Admin</a>
          </nav>
        </div>
      </header>

      <section style={{ maxWidth: 1180, margin: "28px auto 0", padding: "0 22px" }}>
        <div style={{ background: "linear-gradient(120deg,#e6f4e9,#f5fbf6)", borderRadius: 18, padding: "clamp(28px,6vw,64px)", border: "1px solid #d6e9da" }}>
          <p style={{ color: "#176b3a", fontWeight: 800, letterSpacing: 1 }}>WORKLY INDIA MARKETPLACE</p>
          <h1 style={{ maxWidth: 650, fontSize: "clamp(32px,5vw,54px)", lineHeight: 1.08, margin: "12px 0" }}>A better way to shop from trusted sellers.</h1>
          <p style={{ color: "#526158", maxWidth: 600, lineHeight: 1.7 }}>Explore everyday essentials, compare products and shop with confidence on Workly Mart.</p>
          <a href="/products" style={{ display: "inline-block", marginTop: 14, background: "#176b3a", color: "white", padding: "12px 20px", borderRadius: 8, fontWeight: 700 }}>Explore products</a>
        </div>
      </section>

      <section style={{ maxWidth: 1180, margin: "30px auto", padding: "0 22px" }}>
        <h2 style={{ fontSize: 23 }}>Shop by category</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(145px,1fr))", gap: 12 }}>
          {categories.map((category) => <a key={category} href={`/products?category=${encodeURIComponent(category)}`} style={{ background: "white", border: "1px solid #e1e9e2", borderRadius: 12, padding: "22px 16px", fontWeight: 700 }}>{category}<span style={{ display: "block", color: "#176b3a", fontSize: 13, marginTop: 8 }}>Explore →</span></a>)}
        </div>
      </section>

      <section style={{ maxWidth: 1180, margin: "30px auto 60px", padding: "0 22px" }}>
        <h2 style={{ fontSize: 23 }}>Your marketplace, one place</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 14 }}>
          {[["Customer shopping","Browse products, manage your cart and track orders."],["Seller workspace","Apply to sell and manage your own catalogue and orders."],["Secure checkout","Complete payments through verified payment workflows." ]].map(([title, description]) => <article key={title} style={{ background: "white", border: "1px solid #e1e9e2", borderRadius: 12, padding: 20 }}><h3>{title}</h3><p style={{ color: "#66736a", lineHeight: 1.6 }}>{description}</p></article>)}
        </div>
      </section>
      <footer style={{ background: "#12291b", color: "#e7f2e9", padding: "26px 22px", textAlign: "center" }}>© {new Date().getFullYear()} Workly Mart · Workly India</footer>
    </main>
  );
}
