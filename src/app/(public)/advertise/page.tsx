import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Advertise with us",
  description:
    "Reach IT students in Kerala. Advertise on Kerala Internships across our home banner, search banner and search results placements.",
};

const WA_NUMBER = "916235186239";
const WA_MESSAGE = "Hi, I'm interested in advertising on Kerala Internships";

const WA_LINK = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(WA_MESSAGE)}`;

/**
 * A neutral wireframe of a placement. Grey blocks stand in for real
 * content on purpose: no invented logos, names, numbers or screenshots,
 * so the preview only ever claims what the layout actually does.
 */
function Bar({ className = "" }: { className?: string }) {
  return <div className={`rounded bg-line ${className}`} />;
}

function SponsoredTag() {
  return (
    <span className="badge border border-line-strong bg-surface text-ink-subtle">
      Sponsored
    </span>
  );
}

function Placement({
  step,
  title,
  children,
  description,
}: {
  step: string;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:gap-10">
      <div>
        <span className="font-mono text-xs tracking-wide text-ink-subtle">
          {step}
        </span>
        <h2 className="mt-2 font-display text-xl font-bold tracking-[-0.02em] text-ink sm:text-2xl">
          {title}
        </h2>
        <p className="mt-3 max-w-[46ch] text-sm leading-relaxed text-ink-muted">
          {description}
        </p>
      </div>
      <div>{children}</div>
    </div>
  );
}

export default function AdvertisePage() {
  return (
    <div className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-12 sm:px-6 lg:px-8">
      {/* Intro */}
      <div className="max-w-[640px]">
        <h1 className="text-balance font-display text-[clamp(2rem,4vw,3.25rem)] leading-[1.05] font-bold tracking-[-0.035em] text-ink">
          Reach IT students in Kerala.
        </h1>
        <p className="mt-5 text-base leading-relaxed text-ink-muted">
          Kerala Internships is where students across all 14 districts go to
          find verified engineering, product and design roles. If you run a
          training institute or a company, you can place your message in front
          of them while they search.
        </p>

        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
          <a href={WA_LINK} target="_blank" rel="noopener" className="btn-primary">
            Message us on WhatsApp
          </a>
          <p className="text-sm font-medium text-ink-muted">
            Contact us for pricing.
          </p>
        </div>
      </div>

      {/* The three placements */}
      <div className="mt-14 space-y-14">
        <Placement
          step="01"
          title="Home banner"
          description="One wide banner directly below the home search bar and above the latest internships — the first thing a visitor sees after the headline."
        >
          {/* Hero + search bar + banner */}
          <div className="rounded-lg border border-line bg-surface p-5">
            <Bar className="h-4 w-2/3" />
            <Bar className="mt-2.5 h-2.5 w-1/2" />
            <div className="mt-5 flex items-center gap-2 rounded-md border border-line-strong bg-surface-muted px-3 py-2.5">
              <div className="h-2 w-2 shrink-0 rounded-full bg-line-strong" />
              <Bar className="h-2 flex-1" />
              <div className="h-5 w-16 shrink-0 rounded bg-accent-tint" />
            </div>
            <div className="mt-4 flex items-center gap-3 rounded-lg border border-dashed border-line-strong bg-surface-muted p-3">
              <div className="h-12 w-20 shrink-0 rounded border border-line bg-surface" />
              <div className="min-w-0 flex-1">
                <SponsoredTag />
                <Bar className="mt-2 h-2 w-4/5" />
              </div>
              <div className="h-6 w-20 shrink-0 rounded bg-accent-tint" />
            </div>
            <Bar className="mt-4 h-2.5 w-1/3" />
          </div>
        </Placement>

        <Placement
          step="02"
          title="Search banner"
          description="One banner at the top of the search results, above the result count — shown to every student who searches, whatever filters they use."
        >
          <div className="rounded-lg border border-line bg-surface p-5">
            <div className="flex items-center gap-2 rounded-md border border-line-strong bg-surface-muted px-3 py-2.5">
              <div className="h-2 w-2 shrink-0 rounded-full bg-line-strong" />
              <Bar className="h-2 flex-1" />
            </div>
            <div className="mt-4 flex items-center gap-3 rounded-lg border border-dashed border-line-strong bg-surface-muted p-3">
              <div className="h-12 w-20 shrink-0 rounded border border-line bg-surface" />
              <div className="min-w-0 flex-1">
                <SponsoredTag />
                <Bar className="mt-2 h-2 w-3/5" />
              </div>
              <div className="h-6 w-20 shrink-0 rounded bg-accent-tint" />
            </div>
            <Bar className="mt-4 h-2 w-28" />
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="h-20 rounded-lg border border-line bg-surface-muted" />
              <div className="h-20 rounded-lg border border-line bg-surface-muted" />
            </div>
          </div>
        </Placement>

        <Placement
          step="03"
          title="Search results card"
          description="One card placed among the listings themselves, after the 6th result, styled so it reads as sponsored rather than as a role. A page never shows more than two ads."
        >
          <div className="rounded-lg border border-line bg-surface p-5">
            <Bar className="h-2 w-28" />
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-line bg-surface-muted p-3">
                <Bar className="h-2 w-1/2" />
                <Bar className="mt-2 h-3 w-4/5" />
                <Bar className="mt-3 h-2 w-2/3" />
              </div>
              <div className="rounded-lg border border-line bg-surface-muted p-3">
                <Bar className="h-2 w-1/2" />
                <Bar className="mt-2 h-3 w-4/5" />
                <Bar className="mt-3 h-2 w-2/3" />
              </div>
              <div className="rounded-lg border border-dashed border-line-strong bg-surface-muted p-3">
                <SponsoredTag />
                <div className="mt-2.5 h-10 rounded border border-line bg-surface" />
                <Bar className="mt-2.5 h-2 w-3/4" />
                <div className="mt-3 h-5 w-16 rounded bg-accent-tint" />
              </div>
              <div className="rounded-lg border border-line bg-surface-muted p-3">
                <Bar className="h-2 w-1/2" />
                <Bar className="mt-2 h-3 w-4/5" />
                <Bar className="mt-3 h-2 w-2/3" />
              </div>
            </div>
          </div>
        </Placement>
      </div>

      {/* How it works + CTA */}
      <div className="mt-16 grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 className="font-display text-2xl font-bold tracking-[-0.025em] text-ink sm:text-3xl">
            How it works
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            Send us a message with your institute or company name and what you
            would like to promote. We will confirm the placement and the run
            dates, and you send across the creative.
          </p>
        </div>

        <div className="divide-y divide-line border-y border-line lg:col-span-7">
          {[
            {
              n: "01",
              title: "Message us",
              body: "Tell us your institute or company and the placement you want.",
            },
            {
              n: "02",
              title: "Agree the run dates",
              body: "Ads run between a start and end date you choose, and can be paused at any time.",
            },
            {
              n: "03",
              title: "Send your creative",
              body: "A PNG, JPEG or WebP image up to 1 MB, plus one line of text and a link.",
            },
          ].map((item) => (
            <div key={item.n} className="py-5">
              <div className="flex items-baseline gap-3">
                <span className="font-mono text-xs text-ink-subtle">{item.n}</span>
                <div>
                  <h3 className="font-display text-base font-semibold text-ink">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                    {item.body}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Closing CTA */}
      <div className="mt-14 flex flex-col items-start justify-between gap-6 rounded-lg bg-ink px-6 py-10 text-white sm:px-10 md:flex-row md:items-center">
        <div className="max-w-xl">
          <h2 className="font-display text-2xl font-bold tracking-[-0.025em] sm:text-3xl">
            Ready to reach them?
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-white/80">
            Contact us for pricing and availability. Every ad on the site is
            labelled so students always know what they are looking at.
          </p>
        </div>
        <a
          href={WA_LINK}
          target="_blank"
          rel="noopener"
          className="inline-flex shrink-0 items-center justify-center rounded-md bg-white px-5 py-3 text-sm font-semibold text-ink transition-colors hover:bg-accent-tint"
        >
          WhatsApp us
        </a>
      </div>
    </div>
  );
}
