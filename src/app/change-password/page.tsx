import Link from "next/link";
import { KeyRound } from "lucide-react";
import { requireSession } from "@/lib/access";
import { PasswordForm } from "@/components/password-form";

export const dynamic = "force-dynamic";

export default async function ChangePasswordPage() {
  const { user } = await requireSession({ allowPasswordChange: true });
  return <main className="flex min-h-screen flex-col items-center justify-center px-5 py-12"><Link href="/" aria-label="AC home" className="mb-9 inline-flex size-12 items-center justify-center rounded-xl border border-blue-400/30 bg-blue-400/10 text-lg font-bold tracking-tight text-blue-200">AC</Link><div className="w-full max-w-md rounded-2xl border border-white/10 bg-white/[0.025] p-7 sm:p-9"><div className="mb-6 flex size-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04]"><KeyRound className="size-5 text-blue-300" aria-hidden="true" /></div><h1 className="text-2xl font-semibold tracking-tight text-slate-100">{user.mustChangePassword ? "Make this account yours." : "Update your password."}</h1><p className="mb-7 mt-3 text-sm leading-6 text-slate-400">{user.mustChangePassword ? "Replace the temporary password shared by your administrator before continuing." : "Choose a new password for your AC account. Google sign-in will continue to work."}</p><PasswordForm temporary={user.mustChangePassword} /></div>{!user.mustChangePassword && <Link href="/account" className="mt-6 text-sm text-slate-400 hover:text-slate-200">Return to account</Link>}</main>;
}
