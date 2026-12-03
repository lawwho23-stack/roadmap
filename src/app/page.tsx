import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { LandingMotion } from "@/components/motion/landing-motion";
import { AmbientMotionBackground } from "@/components/landing/ambient-motion-bg";
import { StudioRoadmap } from "@/components/landing/studio-roadmap";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-background/72 backdrop-blur-xl">
        <div className="page-container flex h-16 items-center justify-between gap-2 sm:gap-4">
          <Logo />
          <nav
            className="hidden items-center gap-8 text-[13px] font-medium text-muted-foreground md:flex"
            aria-label="Public navigation"
          >
            <a href="#curriculum" className="transition-colors hover:text-foreground">
              Roadmap
            </a>
            <Link href="/membership" className="transition-colors hover:text-foreground">
              Membership
            </Link>
          </nav>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <ThemeToggle />
            <Button asChild variant="outline" size="sm" className="rounded-full px-3.5 sm:px-4">
              <Link href="/sign-in">Member sign in</Link>
            </Button>
          </div>
        </div>
        <div className="hairline-beam" aria-hidden="true" />
      </header>

      <LandingMotion>
        <main>
          {/* Sculpted Obsidian Hero with Animated Motion Background */}
          <section className="relative overflow-hidden">
            <AmbientMotionBackground />
            <div className="page-container relative flex flex-col items-center pt-24 pb-24 text-center sm:pt-32 sm:pb-28 md:pt-36 md:pb-34">
              <span
                data-hero-item
                className="inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-3.5 py-1 font-mono text-[11px] font-medium tracking-[0.04em] text-muted-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-md"
              >
                <span className="size-1.5 rounded-full bg-mint shadow-[0_0_8px_var(--mint)]" aria-hidden="true" />
                Personal Agentic Coding Roadmap
              </span>

              <h1
                data-hero-item
                className="mt-8 max-w-4xl text-[clamp(3rem,7.2vw,5.4rem)] font-medium leading-[1.02] tracking-[-0.048em]"
              >
                <span className="text-platinum">Less searching.</span>
                <br />
                <span className="text-gradient-brand">More building.</span>
              </h1>

              <div data-hero-item className="mt-10 flex flex-wrap items-center justify-center gap-3">
                <Button asChild size="lg" className="rounded-full px-6">
                  <Link href="/membership">
                    Explore membership
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="rounded-full px-6">
                  <a href="#curriculum">
                    View roadmap
                    <ArrowDown className="size-4" aria-hidden="true" />
                  </a>
                </Button>
              </div>
            </div>
            <div className="hairline-beam relative" aria-hidden="true" />
          </section>

          {/* Studio Illuminated Scroll-Spine Roadmap */}
          <section id="curriculum" className="relative py-20 md:py-28">
            <div className="page-container">
              <StudioRoadmap />
            </div>
          </section>

          {/* Quiet Luxury Closing CTA */}
          <section className="page-container pb-24">
            <div
              data-cta-banner
              className="glass-panel relative overflow-hidden rounded-2xl px-7 py-9 sm:px-11 sm:py-11"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-indigo/50 to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 left-1/2 h-48 w-96 -translate-x-1/2 rounded-full bg-indigo/12 blur-3xl"
              />
              <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
                <div>
                  <p className="eyebrow">Full handbook</p>
                  <h2 className="mt-2.5 text-2xl font-medium tracking-[-0.03em] text-foreground sm:text-3xl">
                    Unlock every note &amp; mapped source.
                  </h2>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Button asChild size="lg" className="rounded-full px-6">
                    <Link href="/membership">View membership</Link>
                  </Button>
                  <Button asChild size="lg" variant="outline" className="rounded-full px-6">
                    <Link href="/sign-in">Sign in</Link>
                  </Button>
                </div>
              </div>
            </div>
          </section>
        </main>
      </LandingMotion>

      <footer className="relative bg-background">
        <div className="hairline-beam" aria-hidden="true" />
        <div className="page-container flex flex-col items-start justify-between gap-4 py-8 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <Logo compact />
            <span className="text-xs text-muted-foreground">AC · Agentic Coding Roadmap</span>
          </div>
          <div className="flex items-center gap-7 text-xs text-muted-foreground">
            <Link href="/membership" className="transition-colors hover:text-foreground">
              Membership
            </Link>
            <Link href="/account-help" className="transition-colors hover:text-foreground">
              Need help?
            </Link>
            <Link href="/sign-in" className="transition-colors hover:text-foreground">
              Sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
