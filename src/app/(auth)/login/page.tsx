import type { Metadata } from "next";
import { SignInForm } from "@/components/auth/SignInForm";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <>
      <h1 className="mb-1 text-xl font-bold text-ink">Welcome back</h1>
      <p className="mb-5 text-sm text-ink-muted">
        Log in to browse roles, apply, and track your applications.
      </p>
      <SignInForm
        error={
          error
            ? "Could not confirm your email. Try logging in instead, or sign up again."
            : undefined
        }
      />
    </>
  );
}
