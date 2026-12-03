import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Bookmark, Check, CreditCard, Library, LockKeyhole, Mail, MessageSquare } from "lucide-react";
import { getPublicSettings } from "@/lib/queries";
import { formatMoney } from "@/lib/utils";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { MotionReveal, MotionStagger } from "@/components/motion/primitives";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Membership" };
export const dynamic = "force-dynamic";

export default async function MembershipPage() {
  const settings = await getPublicSettings();
  const features = [
    "Complete Agentic Coding Roadmap & personal notes",
    "Exact Part-to-Source mappings & why each source matters",
    "Searchable library filtered by source, tag, and level",
    "Bookmarks, progress tracking & Google/password sign-in",
  ];

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b border-border bg-background/72 backdrop-blur-xl">
        <div className="page-container flex h-16 items-center justify-between gap-2 sm:gap-4">
          <Logo />
          <div className="flex items-center gap-1.5 sm:gap-2">
            <ThemeToggle />
            <Button asChild variant="outline" size="sm" className="rounded-full px-3.5 sm:px-4">
              <Link href="/sign-in">Member sign in</Link>
            </Button>
          </div>
        </div>
        <div className="hairline-beam" aria-hidden="true" />
      </header>

      <main className="page-container pt-14 pb-24">
        <MotionReveal immediate className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">AC membership</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
            Invest in your next step.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            One membership for the complete roadmap, honest notes, and exact source library.
          </p>
        </MotionReveal>

        {!settings.configured ? (
          <section className="glass-panel mx-auto mt-12 max-w-2xl rounded-2xl p-8 text-center">
            <div className="mx-auto mb-5 grid size-12 place-items-center rounded-xl border border-border bg-surface">
              <CreditCard className="size-5 text-primary" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-semibold text-foreground">Membership details are coming soon</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              AC is being prepared for members. Prices and payment instructions will appear here when membership is available.
            </p>
            {settings.contactUrl && (
              <Button asChild variant="outline" className="mt-6">
                <a href={settings.contactUrl} target="_blank" rel="noopener noreferrer">
                  <MessageSquare />
                  {settings.contactLabel || "Contact AC"}
                </a>
              </Button>
            )}
          </section>
        ) : (
          <>
            <section aria-label="Membership plans" className="mx-auto mt-12 max-w-3xl">
              <MotionStagger immediate className="grid gap-5 md:grid-cols-2">
                {[
                  {
                    label: "Monthly",
                    price: settings.monthlyPrice,
                    period: "month",
                    description: "Build a steady agentic coding habit.",
                    accent: false,
                  },
                  {
                    label: "Annual",
                    price: settings.annualPrice,
                    period: "year",
                    description: "Full access as new parts and notes are added.",
                    accent: true,
                  },
                ].map(({ label, price, period, description, accent }) => (
                  <div
                    key={label}
                    data-motion-item
                    className={`glass-panel relative rounded-2xl p-7 transition-colors ${
                      accent ? "border-primary/40 shadow-[0_14px_38px_-16px_rgba(52,211,153,0.28)]" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-xl font-semibold tracking-tight text-foreground">{label}</h2>
                      {accent && (
                        <span className="rounded-md border border-primary/25 bg-mint-soft px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-primary">
                          Best value
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">{description}</p>
                    <div className="mt-7 flex items-baseline gap-2">
                      <span className="text-4xl font-semibold tracking-tight tabular-nums text-foreground">
                        {price === null ? "Contact us" : formatMoney(price, settings.currency)}
                      </span>
                      {price !== null && <span className="text-sm text-muted-foreground">/ {period}</span>}
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">Manual renewal. No automatic charges.</p>
                    <ul className="mt-7 space-y-3">
                      {features.map(feature => (
                        <li key={feature} className="flex items-start gap-2.5 text-sm text-foreground">
                          <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                    <Button asChild variant={accent ? "default" : "outline"} className="mt-8 w-full">
                      <a href="#payment-instructions">View payment instructions</a>
                    </Button>
                  </div>
                ))}
              </MotionStagger>
            </section>

            <MotionReveal>
              <section
                id="payment-instructions"
                className="glass-panel mx-auto mt-12 max-w-3xl scroll-mt-24 rounded-2xl p-6 sm:p-8"
              >
                <div className="flex items-center gap-3">
                  <CreditCard className="size-5 text-primary" aria-hidden="true" />
                  <h2 className="text-xl font-semibold tracking-tight text-foreground">How to join</h2>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                  Choose a plan and follow the instructions below. After payment, send confirmation through our contact channel
                  and include the email you want to use for AC.
                </p>
                <div className="mt-6 whitespace-pre-wrap rounded-xl border border-border bg-surface/80 p-5 font-mono text-sm leading-7 text-foreground">
                  {settings.paymentInstructions}
                </div>
                {settings.contactUrl && (
                  <Button asChild className="mt-5">
                    <a href={settings.contactUrl} target="_blank" rel="noopener noreferrer">
                      <MessageSquare />
                      {settings.contactLabel || "Send payment confirmation"}
                    </a>
                  </Button>
                )}
                <div className="mt-7 flex gap-3 border-t border-border pt-6 text-sm leading-relaxed text-muted-foreground">
                  <Mail className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  <p>
                    <span className="font-medium text-foreground">Use the same email for both sign-in methods.</span> We’ll
                    create your account and share a temporary password manually. You can then use that email and password, or
                    sign in with the Google account using that exact email.
                  </p>
                </div>
              </section>
            </MotionReveal>
          </>
        )}

        <section className="mx-auto mt-14 max-w-3xl">
          <h2 className="mb-5 text-xl font-semibold tracking-tight text-foreground">Good to know</h2>
          <div className="divide-y divide-border border-y border-border">
            {[
              {
                icon: LockKeyhole,
                question: "When does access start?",
                answer:
                  "Your membership starts when payment is confirmed and your account is activated. We share your temporary password through the confirmation channel. On your first password login, you’ll choose a new one.",
              },
              {
                icon: Bookmark,
                question: "What happens when membership expires?",
                answer:
                  "Your account, bookmarks, and learning history remain. Renew your membership to access the roadmap and library content again.",
              },
              {
                icon: Library,
                question: "Does membership include paid external courses?",
                answer:
                  "AC provides curated links, personal notes, and exact part-to-source guidance. External websites and course creators set their own access requirements and prices.",
              },
              {
                icon: BookOpen,
                question: "Can I learn at my own pace?",
                answer:
                  "Yes. The roadmap gives you a recommended sequence, and you can jump between parts or search the source library whenever you need something specific.",
              },
            ].map(({ icon: Icon, question, answer }) => (
              <details key={question} className="group py-5">
                <summary className="flex list-none items-center gap-3 text-sm font-medium text-foreground [&::-webkit-details-marker]:hidden">
                  <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  {question}
                  <span className="ml-auto text-lg font-normal text-muted-foreground group-open:hidden" aria-hidden="true">
                    +
                  </span>
                  <span className="ml-auto hidden text-lg font-normal text-muted-foreground group-open:inline" aria-hidden="true">
                    −
                  </span>
                </summary>
                <p className="mt-3 pl-7 text-sm leading-7 text-muted-foreground">{answer}</p>
              </details>
            ))}
          </div>
        </section>

        <p className="mt-12 text-center text-sm text-muted-foreground">
          Already a member?{" "}
          <Link href="/sign-in" className="font-medium text-primary hover:underline">
            Sign in to AC
          </Link>
        </p>
      </main>
    </div>
  );
}
