import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { SignInForm } from "@/components/sign-in-form";
import { AmbientMotionBackground } from "@/components/landing/ambient-motion-bg";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ error?: string | string[] }> }) {
  const params = await searchParams;
  const initialError = typeof params.error === "string" ? params.error : undefined;
  const googleEnabled = Boolean(
    process.env.NEON_AUTH_BASE_URL || (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
  );

  return (
    <div className="grid min-h-screen bg-background text-foreground lg:grid-cols-2">
      {/* Left animated studio obsidian panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-border bg-surface/50 p-10 lg:flex">
        <AmbientMotionBackground />
        <div className="relative">
          <Logo />
        </div>
        <div className="relative my-auto max-w-md">
          <p className="eyebrow mb-4">AC · Member Workspace</p>
          <h2 className="text-4xl font-medium leading-[1.08] tracking-[-0.04em]">
            <span className="text-platinum">Your roadmap</span>{" "}
            <span className="text-gradient-brand">is waiting.</span>
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Sign in to read every experience note, explore all 13 mapped sources, and track your progress.
          </p>
        </div>
        <p className="relative font-mono text-xs text-muted-foreground">AC · Agentic Coding Roadmap</p>
      </div>

      {/* Right form panel */}
      <div className="flex flex-col">
        <header className="flex h-16 items-center justify-between px-5 sm:px-8">
          <div className="lg:hidden">
            <Logo compact />
          </div>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            <Link href="/" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
              AC home
            </Link>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-10 sm:px-6">
          <div className="glass-panel rounded-2xl p-7 sm:p-9">
            <p className="eyebrow">Welcome back</p>
            <h1 className="mt-2.5 text-2xl font-medium tracking-[-0.03em] text-foreground sm:text-3xl">
              Sign in to your workspace
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
              Use the email activated after your payment. Both sign-in methods open the same account.
            </p>

            <div className="mt-7">
              <SignInForm googleEnabled={googleEnabled} initialError={initialError} />
            </div>

            <div className="mt-7 flex items-start gap-2.5 rounded-lg border border-border bg-surface/70 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              <p>
                Accounts are created after payment confirmation. Need access or help signing in?{" "}
                <Link href="/account-help" className="font-medium text-foreground underline underline-offset-4 hover:text-primary">
                  Contact AC
                </Link>
                .
              </p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
