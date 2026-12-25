import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Archivo, Figtree } from "next/font/google";
import "./globals.css";
import { SiteChrome } from "@/components/layout/SiteChrome";

const archivo = Archivo({
  subsets: ["latin"],
  weight: "variable",
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});

const figtree = Figtree({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-figtree",
  display: "swap",
});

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
      className={`${GeistSans.variable} ${GeistMono.variable} ${archivo.variable} ${figtree.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col text-slate-900">
        <div className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(900px_420px_at_10%_-10%,rgba(199,210,254,0.55),transparent_60%),radial-gradient(700px_360px_at_90%_0%,rgba(165,243,252,0.35),transparent_55%)]" />
        <SiteChrome>{children}</SiteChrome>
      </body>
    </html>
  );
}
