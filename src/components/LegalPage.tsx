/**
 * Shared chrome for the static legal pages (/terms, /privacy).
 *
 * These are the two links the registration form asks people to agree to, so
 * they are deliberately plain server components with no client JavaScript:
 * whatever else breaks, the thing a user is being asked to consent to has to
 * render.
 */
import Link from "next/link";

export type LegalSection = {
  heading: string;
  /** Each entry renders as its own paragraph. */
  body: string[];
  /** Optional bulleted list rendered after the paragraphs. */
  bullets?: string[];
};

export function LegalPage({
  title,
  effective,
  intro,
  sections,
}: {
  title: string;
  /** Human-readable date, e.g. "1 December 2026". */
  effective: string;
  intro: string;
  sections: LegalSection[];
}) {
  return (
    <section
      style={{
        minHeight: "calc(100dvh - 68px)",
        background: "var(--grad-hero)",
        padding: "3rem 1.5rem 5rem",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <div
        aria-hidden
        style={{
          position: "absolute",
          inset: 0,
          background: "var(--grad-glow)",
          pointerEvents: "none",
        }}
      />

      <div
        className="container"
        style={{ position: "relative", maxWidth: "48rem" }}
      >
        <h1
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "clamp(1.75rem, 3vw, 2.5rem)",
            fontWeight: 800,
            marginBottom: "0.5rem",
          }}
        >
          {title}
        </h1>

        <p
          style={{
            color: "var(--text-subtle)",
            fontSize: "0.875rem",
            marginBottom: "2rem",
          }}
        >
          Effective {effective}
        </p>

        <p
          style={{
            color: "var(--text-muted)",
            fontSize: "1rem",
            lineHeight: 1.7,
            marginBottom: "2.5rem",
          }}
        >
          {intro}
        </p>

        {sections.map((section) => (
          <div key={section.heading} style={{ marginBottom: "2.25rem" }}>
            <h2
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "1.125rem",
                fontWeight: 700,
                marginBottom: "0.75rem",
              }}
            >
              {section.heading}
            </h2>

            {section.body.map((paragraph, i) => (
              <p
                key={i}
                style={{
                  color: "var(--text-muted)",
                  lineHeight: 1.7,
                  marginBottom: "0.75rem",
                }}
              >
                {paragraph}
              </p>
            ))}

            {section.bullets && (
              <ul
                style={{
                  color: "var(--text-muted)",
                  lineHeight: 1.7,
                  paddingLeft: "1.25rem",
                  listStyle: "disc",
                }}
              >
                {section.bullets.map((bullet) => (
                  <li key={bullet} style={{ marginBottom: "0.35rem" }}>
                    {bullet}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}

        <div
          style={{
            borderTop: "1px solid var(--border-muted)",
            paddingTop: "1.5rem",
            marginTop: "3rem",
            color: "var(--text-subtle)",
            fontSize: "0.875rem",
          }}
        >
          <Link href="/terms" style={{ color: "var(--teal-400)" }}>
            Terms of Service
          </Link>
          {" · "}
          <Link href="/privacy" style={{ color: "var(--teal-400)" }}>
            Privacy Policy
          </Link>
        </div>
      </div>
    </section>
  );
}
