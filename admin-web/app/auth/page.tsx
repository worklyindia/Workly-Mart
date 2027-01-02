"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.replace("/");
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setMessage(data.session
          ? "Account created. You are signed in."
          : "Account created. Check your email to confirm your address before signing in.");
        setMode("signin");
      }
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Authentication failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="catalog-page">
      <header className="catalog-header">
        <Link href="/" className="catalog-brand">Workly Mart</Link>
        <Link href="/products" className="catalog-cart">Continue shopping</Link>
      </header>
      <section className="catalog-intro">
        <p className="catalog-eyebrow">WORKLY INDIA MARKETPLACE</p>
        <h1>{mode === "signin" ? "Welcome back" : "Create your account"}</h1>
        <p>Sign in securely with your Workly Mart account.</p>
      </section>
      <form className="catalog-auth-form" onSubmit={submit}>
        <label className="catalog-search">
          <span>Email address</span>
          <input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <label className="catalog-search">
          <span>Password</span>
          <input type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} />
        </label>
        <button className="catalog-view" type="submit" disabled={busy}>{busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}</button>
        {message && <p className="catalog-state" role="status">{message}</p>}
        <p className="catalog-state">
          {mode === "signin" ? "New to Workly Mart? " : "Already registered? "}
          <button className="catalog-text-button" type="button" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setMessage(""); }}>
            {mode === "signin" ? "Create an account" : "Sign in"}
          </button>
        </p>
      </form>
    </main>
  );
}
