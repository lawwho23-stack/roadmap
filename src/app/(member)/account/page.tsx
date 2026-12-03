import Link from "next/link";
import { CalendarDays, CreditCard, KeyRound, Mail, ShieldCheck } from "lucide-react";
import { getMemberContext } from "@/lib/access";
import { getPublicSettings } from "@/lib/queries";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";

export default async function AccountPage() {
  const [context, settings] = await Promise.all([getMemberContext(), getPublicSettings()]);
  const membership = context.membership;
  const status = context.isAdmin
    ? "Administrator"
    : membership?.revokedAt
      ? "Revoked"
      : context.active
        ? "Active"
        : membership
          ? "Expired"
          : "Not active";

  return (
    <div className="max-w-4xl space-y-7">
      <PageHeader
        eyebrow="YOUR ACCOUNT"
        title="Keep your learning connected."
        description="One account for your membership, bookmarks, and progress."
      />

      <section className="glass-panel rounded-xl p-6 sm:p-7" aria-labelledby="profile-heading">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground">
            <Mail className="size-4" aria-hidden="true" />
          </div>
          <h2 id="profile-heading" className="text-lg font-semibold text-foreground">
            Profile
          </h2>
        </div>
        <dl className="grid gap-6 sm:grid-cols-2">
          <div>
            <dt className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Name</dt>
            <dd className="mt-1.5 font-medium text-foreground">{context.user.name}</dd>
          </div>
          <div>
            <dt className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Account email</dt>
            <dd className="mt-1.5 break-all font-medium text-foreground">{context.user.email}</dd>
          </div>
        </dl>
        <p className="mt-6 border-t border-border pt-5 text-sm leading-6 text-muted-foreground">
          Use this email with Google or your AC password. Both methods open this same account. Contact the administrator if
          you need to change your email.
        </p>
      </section>

      <section className="glass-panel rounded-xl p-6 sm:p-7" aria-labelledby="membership-heading">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg border border-border bg-surface text-primary">
              <CreditCard className="size-4" aria-hidden="true" />
            </div>
            <h2 id="membership-heading" className="text-lg font-semibold text-foreground">
              Membership
            </h2>
          </div>
          <Badge variant={context.active || context.isAdmin ? "success" : "outline"}>{status}</Badge>
        </div>
        {context.isAdmin ? (
          <p className="text-sm leading-6 text-muted-foreground">
            Your administrator account can preview all published content and manage AC.
          </p>
        ) : (
          <>
            <dl className="grid gap-6 sm:grid-cols-3">
              <div>
                <dt className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Plan</dt>
                <dd className="mt-1.5 font-medium capitalize text-foreground">{membership?.plan || "No membership"}</dd>
              </div>
              <div>
                <dt className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Access starts</dt>
                <dd className="mt-1.5 font-medium text-foreground">{formatDate(membership?.startsAt)}</dd>
              </div>
              <div>
                <dt className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Access ends</dt>
                <dd className="mt-1.5 inline-flex items-center gap-2 font-medium text-foreground">
                  <CalendarDays className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  {formatDate(membership?.expiresAt)}
                </dd>
              </div>
            </dl>
            <p className="mt-6 text-sm leading-6 text-muted-foreground">
              Membership renewals are confirmed manually. Your account, bookmarks, and progress remain saved when access
              expires.
            </p>
            <div className="mt-5">
              <Button asChild variant="outline">
                <Link href="/membership">{context.active ? "View renewal instructions" : "Activate or renew membership"}</Link>
              </Button>
            </div>
          </>
        )}
      </section>

      <section className="glass-panel rounded-xl p-6 sm:p-7" aria-labelledby="signin-heading">
        <div className="mb-4 flex items-center gap-3">
          <ShieldCheck className="size-5 text-muted-foreground" aria-hidden="true" />
          <h2 id="signin-heading" className="text-lg font-semibold text-foreground">
            Sign-in and support
          </h2>
        </div>
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
          You can update your password here. If you forget it, use Google with your purchased email or contact the
          administrator for a temporary password.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button asChild variant="outline">
            <Link href="/change-password">
              <KeyRound className="size-4" aria-hidden="true" />
              Change password
            </Link>
          </Button>
          {settings.contactUrl && (
            <Button asChild variant="ghost">
              <a href={settings.contactUrl} target="_blank" rel="noopener noreferrer">
                {settings.contactLabel || "Contact administrator"}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </Button>
          )}
        </div>
      </section>
    </div>
  );
}
