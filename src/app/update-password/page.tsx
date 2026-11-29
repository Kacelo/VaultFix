"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { updatePassword } from "@/lib/supabase/actions";

/**
 * Sets a new password.
 *
 * Reached from the emailed recovery link, which has already put a session in
 * place by the time this renders — proxy.ts sends anyone without one back to
 * the sign-in page, so this form can assume it has something to update.
 */
export default function UpdatePasswordPage() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const mismatch = confirm.length > 0 && password !== confirm;
  const tooShort = password.length > 0 && password.length < 8;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const formData = new FormData();
    formData.set("password", password);
    formData.set("confirm", confirm);

    // On success the action redirects, so control never returns here.
    const result = await updatePassword(null, formData);

    if (result?.error) {
      setError(result.error);
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        minHeight: "calc(100dvh - 68px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem 1.5rem",
        background: "var(--grad-hero)",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        aria-hidden
        style={{ position: "absolute", inset: 0, background: "var(--grad-glow)", pointerEvents: "none" }}
      />

      <div
        className="glass animate-fade-up"
        style={{ width: "100%", maxWidth: 440, padding: "2.5rem 2rem", position: "relative" }}
      >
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
            Choose a new password
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
            You&apos;ll be signed in once it&apos;s saved.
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
          <div style={{ marginBottom: "1.125rem" }}>
            <label htmlFor="new-password" className="label">
              New password
            </label>
            <input
              id="new-password"
              type="password"
              className="input"
              placeholder="Min. 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
            />
            {tooShort && (
              <p style={{ fontSize: "0.8rem", color: "var(--amber-300)", marginTop: "0.375rem" }}>
                At least 8 characters.
              </p>
            )}
          </div>

          <div style={{ marginBottom: "1.5rem" }}>
            <label htmlFor="confirm-password" className="label">
              Confirm new password
            </label>
            <input
              id="confirm-password"
              type="password"
              className="input"
              placeholder="Type it again"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              autoComplete="new-password"
            />
            {mismatch && (
              <p style={{ fontSize: "0.8rem", color: "var(--amber-300)", marginTop: "0.375rem" }}>
                These two don&apos;t match yet.
              </p>
            )}
          </div>

          <button
            id="update-password-btn"
            type="submit"
            className="btn-primary"
            disabled={loading || password.length < 8 || password !== confirm}
            style={{ width: "100%", justifyContent: "center", fontSize: "1rem", padding: "0.875rem" }}
          >
            {loading ? "Saving…" : "Save new password"}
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
          <Link href="/login" style={{ color: "var(--teal-400)", fontWeight: 600 }}>
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
