"use client";

import { usePathname } from "next/navigation";
import { Header } from "./Header";
import type { ReactNode } from "react";

/**
 * The site chrome (header + footer). Hidden on "/" so the landing —
 * the sign-in wall for signed-out visitors — can use the full
 * screen without a navbar.
 */
export function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/" || pathname === "/login") return <>{children}</>;
  return (
    <>
      <Header />
      <main className="flex flex-1 flex-col">{children}</main>
      <footer className="border-t border-indigo-100/80 bg-white/70 py-8 text-center text-sm text-slate-500 backdrop-blur">
        <span className="font-semibold text-slate-700">Kerala Internships</span> - a
        smart internship platform for Kerala. Built with care.
      </footer>
    </>
  );
}
