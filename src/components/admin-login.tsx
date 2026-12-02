"use client";

import { useState } from "react";

export function AdminLogin() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to sign in.");
      window.location.reload();
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "Unable to sign in.");
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-[70vh] place-items-center px-5">
      <form onSubmit={submit} className="w-full max-w-sm">
        <p className="eyebrow">The Hood Collection</p>
        <h1 className="mt-3 text-4xl tracking-tightest">Admin sign in</h1>
        <label className="mt-8 block text-xs">
          Password
          <input required type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 h-12 w-full border border-line bg-white px-3 text-sm" />
        </label>
        {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
        <button disabled={busy} className="mt-5 h-12 w-full bg-ink text-xs uppercase tracking-[0.12em] text-white disabled:opacity-50">{busy ? "Checking…" : "Sign in"}</button>
      </form>
    </main>
  );
}
