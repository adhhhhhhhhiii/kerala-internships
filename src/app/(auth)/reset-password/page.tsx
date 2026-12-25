import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = { title: "Choose a new password" };

/**
 * Landed on from the email recovery link (via /auth/callback, which
 * exchanges the code for a session). Without a session the link is
 * expired/invalid — ask for a new one instead of showing the form.
 */
export default async function ResetPasswordPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <>
        <h1 className="mb-1 text-xl font-bold text-slate-900">
          This link has expired
        </h1>
        <p className="mb-5 text-sm text-slate-600">
          Reset links are single-use and short-lived. Request a fresh one and
          open it right away.
        </p>
        <Link href="/forgot-password" className="btn-primary block w-full text-center">
          Request a new link
        </Link>
      </>
    );
  }

  return (
    <>
      <h1 className="mb-1 text-xl font-bold text-slate-900">
        Choose a new password
      </h1>
      <p className="mb-5 text-sm text-slate-600">
        Signed in as {user.email} — pick a password you haven&apos;t used here
        before.
      </p>
      <ResetPasswordForm />
    </>
  );
}
