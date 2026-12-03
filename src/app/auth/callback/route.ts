import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ensureCurrentUserProfile } from "@/lib/supabase/actions";

/**
 * OAuth and magic-link landing point: exchanges the code for a session, then
 * makes sure the relational profile exists.
 *
 * That second step is the fix for sign-ins that never pass through the register
 * form. Without it Google produced a valid session with no `users` row, leaving
 * an account that could not do anything — and the dashboard asking a signed-in
 * user to sign in.
 */
/**
 * Where the callback is allowed to send someone afterwards.
 *
 * `redirectTo` arrives in a URL anybody can craft and send, so it is treated
 * as untrusted. Only a path on this site is accepted: it must begin with a
 * single "/" (a leading "//" or "/\\" is read by browsers as another origin)
 * and carry no scheme. Anything else falls back to the dashboard.
 */
function safeRedirect(value: string | null): string {
  if (!value) return "/dashboard";
  if (!value.startsWith("/")) return "/dashboard";
  if (value.startsWith("//") || value.startsWith("/\\")) return "/dashboard";
  return value;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeRedirect(searchParams.get("redirectTo"));

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=missing-code`);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    // This route is the landing point for THREE flows — Google, magic link and
    // the signup/recovery confirmation emails — so the failure is deliberately
    // not described as a Google one. It used to be, which sent anyone debugging
    // a broken confirmation email looking at OAuth configuration.
    //
    // The reason is logged because it is the only place it exists: the redirect
    // below cannot carry it (it would be shown to the user and put in their
    // browser history), and `exchangeCodeForSession` is where PKCE fails when
    // the verifier cookie is missing — the single most common cause, and one
    // that is indistinguishable from the others without this line.
    console.error(
      `[auth] code exchange failed: ${error.message} ` +
        `(status ${error.status ?? "?"}, code ${error.code ?? "?"})`
    );
    return NextResponse.redirect(`${origin}/login?error=exchange-failed`);
  }

  try {
    // Create-only, and it reads the identity from the freshly minted session
    // rather than from the URL.
    await ensureCurrentUserProfile();
  } catch {
    // The session is valid but there is no usable profile behind it. Failing
    // loudly beats dropping the user onto a dashboard that cannot load.
    return NextResponse.redirect(`${origin}/login?error=profile-setup-failed`);
  }

  return NextResponse.redirect(`${origin}${next}`);
}
