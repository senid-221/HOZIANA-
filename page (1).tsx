"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function LoginForm() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const params = useSearchParams();

  async function submit() {
    if (!password || loading) return;
    setLoading(true);
    setError("");

    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });

    setLoading(false);
    if (!res.ok) {
      setError("Incorrect password.");
      return;
    }
    router.push(params.get("next") || "/");
    router.refresh();
  }

  return (
    <main
      style={{
        maxWidth: 360,
        margin: "20dvh auto 0",
        fontFamily: "system-ui, sans-serif",
        padding: "0 16px",
      }}
    >
      <h1 style={{ fontSize: "1.3rem", margin: 0 }}>HOZIANA</h1>
      <p style={{ color: "#71685a", fontSize: "0.9rem", margin: "4px 0 16px" }}>
        Enter the access password to continue.
      </p>
      <input
        type="password"
        autoFocus
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
        placeholder="Password"
        style={{
          width: "100%",
          padding: "10px 12px",
          borderRadius: 8,
          border: "1px solid #dcd6c8",
          boxSizing: "border-box",
          fontSize: "0.95rem",
        }}
      />
      {error && <p style={{ color: "#b4502e", fontSize: "0.85rem" }}>{error}</p>}
      <button
        onClick={submit}
        disabled={loading}
        style={{
          marginTop: 12,
          width: "100%",
          padding: "10px",
          borderRadius: 8,
          border: "none",
          background: "#1b1a17",
          color: "#fff",
          fontWeight: 600,
          cursor: loading ? "not-allowed" : "pointer",
        }}
      >
        {loading ? "Checking…" : "Enter"}
      </button>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
