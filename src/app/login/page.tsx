import type { Metadata } from "next";
import { SignInWall } from "@/components/landing/SignInWall";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <SignInWall
      error={
        error
          ? "Could not confirm your email. Try logging in instead, or sign up again."
          : undefined
      }
    />
  );
}
