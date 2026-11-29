/**
 * Transactional email.
 *
 * A plain `fetch` to Resend's REST API rather than their SDK, deliberately:
 * this project's deploys have been fragile enough without another package in
 * the install graph, and the request is a dozen lines.
 *
 * NOTHING IN HERE EVER THROWS. Email is a side effect of an action that has
 * already succeeded — a job is assigned whether or not the notification
 * lands, so a provider outage must never roll that back or surface an error
 * to the person who did the assigning. Every failure is logged and swallowed,
 * and the caller gets a boolean it is free to ignore.
 */

/**
 * Sender used when `EMAIL_FROM` is unset.
 *
 * faultfx.com is verified in Resend, so this is a real, deliverable address
 * rather than Resend's `onboarding@resend.dev` test sender — which only ever
 * delivers to the account owner. The difference matters because a missing
 * environment variable on Vercel has already cost this project a week once:
 * with a verified domain as the default, that mistake degrades to "sent from
 * the right address anyway" instead of "every electrician silently gets
 * nothing".
 */
const FALLBACK_FROM = "FaultFx <noreply@faultfx.com>";

/** Where links in emails point when nothing else says otherwise. */
const PRODUCTION_URL = "https://faultfx.com";

/** Long enough for a slow API, short enough not to pin the serverless invocation. */
const TIMEOUT_MS = 8000;

export type OutgoingEmail = {
  to: string;
  subject: string;
  /** Rendered HTML body. */
  html: string;
  /** Plain-text alternative. Not optional: a mail client that cannot render
   *  HTML should still get a readable message, and its absence is a common
   *  reason mail is scored as spam. */
  text: string;
};

/**
 * Sends one email. Returns whether it was accepted by the provider.
 *
 * With no `RESEND_API_KEY` configured the message is logged instead of sent.
 * That keeps local development, `vitest` and the Vercel build working with no
 * credentials at all, and makes "email is not configured" visible in the logs
 * rather than silent.
 */
export async function sendEmail(email: OutgoingEmail): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.info(
      `[email] RESEND_API_KEY is not set — not sending "${email.subject}" to ${email.to}.`
    );
    return false;
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || FALLBACK_FROM,
        to: [email.to],
        subject: email.subject,
        html: email.html,
        text: email.text,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (!response.ok) {
      // Resend puts the reason in the body; without it "400" says nothing.
      const detail = await response.text().catch(() => "");
      console.error(
        `[email] Resend rejected "${email.subject}" for ${email.to}: ${response.status} ${detail}`
      );
      return false;
    }

    return true;
  } catch (err) {
    // Network failure, DNS, or the timeout above.
    console.error(
      `[email] Could not send "${email.subject}" to ${email.to}:`,
      err instanceof Error ? err.message : err
    );
    return false;
  }
}

/**
 * The absolute base URL to put in links.
 *
 * Prefers the configured app URL over the request's own host, because a
 * notification sent from a preview deployment should still link somewhere a
 * recipient can actually use.
 *
 * The last resort is the production URL rather than an empty string: an empty
 * base turns every link in the email into a bare path like `/dashboard`, which
 * is dead in a mail client. A link to production is wrong only on an
 * unconfigured preview deploy, and is still clickable there.
 */
export function appUrl(requestOrigin?: string): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "") ||
    requestOrigin?.replace(/\/+$/, "") ||
    PRODUCTION_URL
  );
}
