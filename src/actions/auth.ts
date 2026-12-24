"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { homeFor } from "@/lib/auth";
import { requestOrigin } from "@/lib/origin";
import {
  chooseRoleSchema,
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
} from "@/lib/validations/auth";
import { firstMessage } from "@/lib/utils";
import type { ActionState } from "@/lib/types";

/**
 * Supabase returns a generic error when the auth server is unreachable
 * (stack down, Docker sleeping, DNS/timeouts). That must NOT be reported
 * as "Invalid email or password" — the credentials may be perfectly fine.
 */
function isUnreachable(error: {
  name?: string;
  message?: string;
}): boolean {
  if (error.name === "AuthRetryableFetchError") return true;
  return /fetch failed|ECONNREFUSED|ENOTFOUND|ETIMEDOUT|EAI_AGAIN|socket hang up|network/i.test(
    error.message ?? "",
  );
}

const UNREACHABLE_MSG =
  "Can't reach the sign-in server. Make sure Supabase is running (npx supabase start), then try again.";

export async function signUp(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = signupSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
    role: formData.get("role"),
  });
  if (!parsed.success) return { error: firstMessage(parsed.error) };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      // The database trigger sanitises this: 'company' is honoured,
      // everything else (including 'admin') becomes 'student'.
      data: { full_name: parsed.data.fullName, role: parsed.data.role },
    },
  });

  if (error) {
    if (isUnreachable(error)) return { error: UNREACHABLE_MSG };
    if (error.code === "user_already_exists" || error.code === "email_exists") {
      return { error: "An account with this email already exists." };
    }
    if (error.code === "weak_password") {
      return { error: "Choose a stronger password (at least 8 characters)." };
    }
    if (error.code === "over_email_send_rate_limit") {
      return {
        error: "Too many attempts — wait a minute and try again.",
      };
    }
    return { error: error.message };
  }
  if (data.session) redirect(homeFor(parsed.data.role));

  return {
    success:
      "Account created. Check your email to confirm your address, then sign in.",
  };
}

export async function signIn(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: firstMessage(parsed.error) };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  if (error) {
    if (isUnreachable(error)) return { error: UNREACHABLE_MSG };
    if (error.code === "email_not_confirmed") {
      return {
        error:
          "Confirm your email address first — check your inbox for the link.",
      };
    }
    if (error.code === "over_request_rate_limit") {
      return { error: "Too many attempts — wait a minute and try again." };
    }
    if (
      error.code === "invalid_credentials" ||
      error.code === "user_not_found" ||
      error.code === "bad_code_verifier" ||
      !error.code
    ) {
      return { error: "Invalid email or password" };
    }
    return { error: error.message };
  }

  // The sign-in response already carries the user — reuse it instead of
  // calling auth.getUser() again (one fewer network roundtrip).
  const { data: profileRow } = await supabase
    .from("profiles")
    .select("id, role")
    .eq("id", data.user.id)
    .maybeSingle();
  if (!profileRow) return { error: "Account not found" };

  redirect(homeFor(profileRow.role));
}

/**
 * Password recovery, step 1: email the user a reset link.
 * Always reports success so the form can't be used to probe
 * which emails have accounts.
 */
export async function requestPasswordReset(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get("email"),
  });
  if (!parsed.success) return { error: firstMessage(parsed.error) };

  const supabase = await createClient();
  const origin = await requestOrigin();

  const { error } = await supabase.auth.resetPasswordForEmail(
    parsed.data.email,
    {
      // The callback exchanges the code for a session, then lands on
      // the page where the new password is chosen.
      redirectTo: `${origin}/auth/callback?next=/reset-password`,
    },
  );
  if (error) {
    if (isUnreachable(error)) return { error: UNREACHABLE_MSG };
    if (error.code === "over_email_send_rate_limit") {
      return { error: "Too many attempts — wait a minute and try again." };
    }
    return { error: "Couldn't send the reset email — please try again." };
  }

  return {
    success: "If that email is registered, we've sent a link",
  };
}

/**
 * Password recovery, step 2: set the new password. The recovery link
 * established a session in /auth/callback, so updateUser() is allowed.
 */
export async function resetPassword(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = resetPasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) return { error: firstMessage(parsed.error) };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });
  if (error) {
    if (isUnreachable(error)) return { error: UNREACHABLE_MSG };
    if (
      error.code === "session_expired" ||
      error.code === "session_not_found" ||
      error.code === "refresh_token_not_found" ||
      error.code === "bad_code_verifier"
    ) {
      return {
        error: "This reset link has expired — request a new one.",
      };
    }
    if (error.code === "weak_password") {
      return { error: "Choose a stronger password (at least 8 characters)." };
    }
    return { error: "Couldn't update your password — please try again." };
  }

  redirect("/");
}

/**
 * "Continue with Google". Builds the provider URL on the server and
 * hands the browser to it — no browser-side Supabase client exists in
 * this app, and every other mutation here is a server action too.
 *
 * skipBrowserRedirect lets us return the URL to React so the redirect
 * goes through Next's own navigation instead of a raw window.location
 * assignment. The PKCE verifier is written to the session cookies by
 * this call and read back by /auth/callback once Google returns.
 *
 * Declared with no parameters: unlike the other actions there is no
 * form data to read. React still passes (prevState, formData) — they
 * are simply ignored.
 */
export async function signInWithGoogle(): Promise<ActionState> {
  const supabase = await createClient();
  const origin = await requestOrigin();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      // /auth/callback makes the final call: an unclaimed role goes to
      // /choose-role, everyone else to wherever `next` says.
      redirectTo: `${origin}/auth/callback?next=/`,
      skipBrowserRedirect: true,
    },
  });

  if (error) {
    if (isUnreachable(error)) return { error: UNREACHABLE_MSG };
    if (error.code === "provider_disabled") {
      return { error: "Google sign-in isn't enabled on this server." };
    }
    if (error.code === "over_request_rate_limit") {
      return { error: "Too many attempts — wait a minute and try again." };
    }
    return { error: "Couldn't start Google sign-in — please try again." };
  }

  redirect(data.url);
}

/**
 * The one-time role claim after a Google signup. The DB created the
 * row as 'student' with role_confirmed = false, and
 * protect_profile_role() permits exactly one student ->
 * (student|company) transition, after which the column freezes again.
 * 'admin' is rejected by the trigger even if the wire value is forged.
 */
export async function chooseRole(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = chooseRoleSchema.safeParse({ role: formData.get("role") });
  if (!parsed.success) return { error: firstMessage(parsed.error) };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profileRow } = await supabase
    .from("profiles")
    .select("role, role_confirmed")
    .eq("id", user.id)
    .maybeSingle();
  if (!profileRow) return { error: "Account not found" };
  // Already claimed (double submit, stale tab) — go where it landed.
  if (profileRow.role_confirmed) redirect(homeFor(profileRow.role));

  const { data: updated, error } = await supabase
    .from("profiles")
    .update({ role: parsed.data.role })
    // Atomic guard: only ever touches an unconfirmed row.
    .eq("id", user.id)
    .eq("role_confirmed", false)
    .select("id");

  if (error) {
    if (isUnreachable(error)) return { error: UNREACHABLE_MSG };
    if (/cannot be changed/.test(error.message)) {
      return { error: "That account type has already been set." };
    }
    return { error: "Couldn't save your account type — please try again." };
  }

  if (updated && updated.length > 0) {
    redirect(homeFor(parsed.data.role));
  }

  // 0 rows: confirmed between our read and this write. Follow reality
  // rather than the choice that just lost the race.
  const { data: fresh } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  redirect(homeFor(fresh?.role ?? "student"));
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
