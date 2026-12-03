import type { Metadata } from "next";
import Link from "next/link";
import { KeyRound, Mail, MessageSquare, ShieldCheck } from "lucide-react";
import { getPublicSettings } from "@/lib/queries";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Account help" };
export const dynamic = "force-dynamic";

export default async function AccountHelpPage() {
  const settings = await getPublicSettings();
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b border-border bg-background/72 backdrop-blur-xl">
        <div className="page-container flex h-16 items-center justify-between gap-2 sm:gap-4">
          <Logo />
          <div className="flex items-center gap-1.5 sm:gap-2">
            <ThemeToggle />
            <Button asChild variant="outline" size="sm" className="rounded-full px-3.5 sm:px-4">
              <Link href="/sign-in">Sign in</Link>
            </Button>
          </div>
        </div>
        <div className="hairline-beam" aria-hidden="true" />
      </header>

      <main className="page-container py-14 sm:py-20">
        <div className="mx-auto max-w-xl">
          <div className="mb-6 grid size-11 place-items-center rounded-xl border border-indigo/25 bg-indigo-soft text-indigo">
            <KeyRound className="size-5" aria-hidden="true" />
          </div>
          <p className="eyebrow">Account assistance</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">Let’s get you back in.</h1>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            If you’ve forgotten your password, contact AC through the payment-confirmation channel. We’ll help verify your
            account and share a new temporary password manually.
          </p>

          <div className="glass-panel mt-8 space-y-5 rounded-2xl p-6">
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-semibold text-foreground">Include your account email</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  Use the email you provided when your payment was confirmed. Never send your current password.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 border-t border-border pt-5">
              <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-semibold text-foreground">You can also use Google</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  If your AC email is a Google account, choose Google on the sign-in page using that exact email. It opens
                  your existing membership and progress.
                </p>
              </div>
            </div>
          </div>

          {settings.contactUrl ? (
            <Button asChild size="lg" className="mt-7">
              <a href={settings.contactUrl} target="_blank" rel="noopener noreferrer">
                <MessageSquare />
                {settings.contactLabel || "Contact AC"}
              </a>
            </Button>
          ) : (
            <p className="mt-7 rounded-xl border border-border bg-surface/70 p-4 text-sm leading-relaxed text-muted-foreground">
              Use the contact channel where you confirmed your payment. A public support link has not been configured yet.
            </p>
          )}

          <p className="mt-8 text-sm text-muted-foreground">
            Remembered your password?{" "}
            <Link href="/sign-in" className="font-medium text-primary hover:underline">
              Return to sign in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
