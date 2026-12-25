"use client";

import Brusha from "@/components/ui/brusha-illustration-studio-hero";

export function HeroBrusha() {
  return (
    <Brusha
      showNav={false}
      brand="Kerala Internships"
      navLinks={[]}
      copy={{
        headline: ["Find your next", "internship in Kerala"],
        description: [
          "Kerala Internships helps students discover real IT internships across the state,",
          "and helps companies find the right talent  by district, tech park, skills, and more.",
        ],
        navCta: { label: "Browse internships", href: "/internships" },
        primaryCta: { label: "Browse internships", href: "/internships" },
        secondaryCta: { label: "For companies", href: "/signup" },
      }}
    />
  );
}
