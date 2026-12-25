import type { Metadata } from "next";
// Geist ships with the `geist` package (next/font/local under the hood),
// so fonts are self-hosted - no fonts.googleapis.com roundtrip at build
// or render time.
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { Header } from "@/components/layout/Header";

export const metadata: Metadata = {
  title: {
    default: "Kerala Internships - Smart internships across Kerala",
    template: "%s | Kerala Internships",
  },
  description:
    "Kerala Internships helps students discover IT internships across Kerala and helps companies find the right talent, faster.",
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
        <footer className="border-t border-indigo-100/80 bg-white/70 py-8 text-center text-sm text-slate-500 backdrop-blur">
          <span className="font-semibold text-slate-700">Kerala Internships</span> - a
          smart internship platform for Kerala. Built with care.
        </footer>
      </body>
    </html>
  );
}
