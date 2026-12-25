import type { Metadata } from "next";
import { SignupForm } from "@/components/auth/SignupForm";

export const metadata: Metadata = { title: "Sign up" };

export default function SignupPage() {
  return (
    <>
      <h1 className="mb-1 text-xl font-bold text-slate-900">Create your account</h1>
      <p className="mb-5 text-sm text-slate-600">
        Students find internships; companies post them.
      </p>
      <SignupForm />
    </>
  );
}
