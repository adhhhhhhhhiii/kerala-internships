import type { Metadata } from "next";
// Geist ships with the `geist` package (next/font/local under the hood),
// so fonts are self-hosted — no fonts.googleapis.com roundtrip at build
// or render time (that request took 8s+ on this network and stalled the
// first render of every dev session).
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { Header } from "@/components/layout/Header";

export const metadata: Metadata = {
  title: {
    default: "Kerala Internships — Find IT internships across Kerala",
    template: "%s | Kerala Internships",
  },
  description:
    "Discover internships at IT companies across Kerala. Search by district, tech park, skills, mode and payment.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <Header />
        <main className="flex flex-1 flex-col">{children}</main>
        <footer className="border-t border-zinc-200 bg-white py-6 text-center text-sm text-zinc-500">
          Kerala Internships — a student portfolio project. Built with Next.js
          and Supabase.
        </footer>
      </body>
    </html>
  );
}
