import Link from "next/link";
import { KeyRound } from "lucide-react";
import { requireSession } from "@/lib/access";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { PasswordForm } from "@/components/password-form";

export const dynamic = "force-dynamic";

export default async function ChangePasswordPage() {
  const { user } = await requireSession({ allowPasswordChange: true });
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background px-5 py-12 text-foreground">
      <div className="mb-8 flex w-full max-w-md items-center justify-between">
        <Logo compact />
        <ThemeToggle />
      </div>
      <div className="glass-panel w-full max-w-md rounded-2xl p-7 sm:p-9">
        <div className="mb-6 flex size-11 items-center justify-center rounded-xl border border-indigo/25 bg-indigo-soft text-indigo">
          <KeyRound className="size-5" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          {user.mustChangePassword ? "Make this account yours." : "Update your password."}
        </h1>
        <p className="mt-3 mb-7 text-sm leading-6 text-muted-foreground">
          {user.mustChangePassword
            ? "Replace the temporary password shared by your administrator before continuing."
            : "Choose a new password for your AC account. Google sign-in will continue to work."}
        </p>
        <PasswordForm temporary={user.mustChangePassword} />
      </div>
      {!user.mustChangePassword && (
        <Link href="/account" className="mt-6 text-sm text-muted-foreground transition-colors hover:text-foreground">
          Return to account
        </Link>
      )}
    </main>
  );
}
