import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <>
      <h1 className="mb-1 text-xl font-bold text-slate-900">Welcome back</h1>
      <p className="mb-5 text-sm text-slate-600">
        Log in to continue your search.
      </p>
      {error && (
        <p className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          Could not confirm your email. Try logging in instead, or sign up
          again.
        </p>
      )}
      <LoginForm />
    </>
  );
}
