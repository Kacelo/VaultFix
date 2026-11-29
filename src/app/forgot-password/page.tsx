"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { requestPasswordReset } from "@/lib/supabase/actions";

const shell = {
  minHeight: "calc(100dvh - 68px)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "2rem 1.5rem",
  background: "var(--grad-hero)",
  position: "relative" as const,
  overflow: "hidden",
};

const card = {
  width: "100%",
  maxWidth: 440,
  padding: "2.5rem 2rem",
  position: "relative" as const,
};

/**
 * Starts a password reset.
 *
 * The confirmation is shown whether or not that address has an account — the
 * action deliberately answers the same way either way, so this screen must
 * not imply otherwise.
 */
export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const formData = new FormData();
    formData.set("email", email);

    const result = await requestPasswordReset(null, formData);

    if (result?.error) {
      setError(result.error);
    } else {
      setSent(true);
    }
    setLoading(false);
  }

  if (sent) {
    return (
      <div style={shell}>
        <div
          aria-hidden
          style={{ position: "absolute", inset: 0, background: "var(--grad-glow)", pointerEvents: "none" }}
        />
        <div className="glass animate-fade-up" style={{ ...card, textAlign: "center" }}>
          <div style={{ fontSize: "2.5rem", marginBottom: "1rem" }}>📬</div>
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "1.5rem",
              fontWeight: 800,
              marginBottom: "0.75rem",
            }}
          >
            Check your email
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", lineHeight: 1.7 }}>
            If an account exists for{" "}
            <strong style={{ color: "var(--text)" }}>{email}</strong>, a link to
            set a new password is on its way. It expires after a short while, so
            use it soon.
          </p>
          <p style={{ marginTop: "1.5rem", fontSize: "0.875rem" }}>
            <Link href="/login" style={{ color: "var(--teal-400)", fontWeight: 600 }}>
              Back to sign in
            </Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={shell}>
      <div
        aria-hidden
        style={{ position: "absolute", inset: 0, background: "var(--grad-glow)", pointerEvents: "none" }}
      />

      <div className="glass animate-fade-up" style={card}>
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <div
            style={{
              width: 52,
              height: 52,
              background: "linear-gradient(135deg, #0d9488, #14b8a6)",
              borderRadius: 14,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "1.4rem",
              fontWeight: 800,
              color: "#fff",
              fontFamily: "var(--font-display)",
              boxShadow: "0 0 30px rgba(20,184,166,0.3)",
              margin: "0 auto 1rem",
            }}
          >
            V
          </div>
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "1.75rem",
              fontWeight: 800,
              marginBottom: "0.375rem",
            }}
          >
            Reset your password
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
            We&apos;ll email you a link to set a new one.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            style={{
              background: "rgba(239,68,68,0.1)",
              border: "1px solid rgba(239,68,68,0.25)",
              borderRadius: "var(--radius-sm)",
              padding: "0.75rem 1rem",
              color: "#fca5a5",
              fontSize: "0.875rem",
              marginBottom: "1.25rem",
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div style={{ marginBottom: "1.5rem" }}>
            <label htmlFor="reset-email" className="label">
              Email address
            </label>
            <input
              id="reset-email"
              type="email"
              className="input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>

          <button
            id="reset-submit-btn"
            type="submit"
            className="btn-primary"
            disabled={loading || !email.trim()}
            style={{ width: "100%", justifyContent: "center", fontSize: "1rem", padding: "0.875rem" }}
          >
            {loading ? "Sending…" : "Send reset link"}
          </button>
        </form>

        <p
          style={{
            textAlign: "center",
            marginTop: "1.75rem",
            fontSize: "0.875rem",
            color: "var(--text-muted)",
          }}
        >
          Remembered it?{" "}
          <Link href="/login" style={{ color: "var(--teal-400)", fontWeight: 600 }}>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
