"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { AlertCircle, Eye, EyeOff, LoaderCircle, LockKeyhole } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4">
      <path
        fill="#4285F4"
        d="M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-2 3.02v2.51h3.24c1.89-1.74 2.98-4.3 2.98-7.36Z"
      />
      <path
        fill="#34A853"
        d="M12 22c2.7 0 4.96-.9 6.62-2.41l-3.24-2.51c-.9.6-2.05.96-3.38.96-2.6 0-4.8-1.76-5.59-4.12H3.07v2.59A10 10 0 0 0 12 22Z"
      />
      <path
        fill="#FBBC05"
        d="M6.41 13.92A6 6 0 0 1 6.1 12c0-.67.11-1.32.31-1.92V7.49H3.07A10 10 0 0 0 2 12c0 1.61.38 3.14 1.07 4.51l3.34-2.59Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.96c1.47 0 2.79.51 3.83 1.51l2.87-2.87A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.93 5.49l3.34 2.59C7.2 7.72 9.4 5.96 12 5.96Z"
      />
    </svg>
  );
}

export function SignInForm({ googleEnabled = false, initialError }: { googleEnabled?: boolean; initialError?: string }) {
  const [pending, setPending] = useState<"password" | "google" | null>(null);
  const [error, setError] = useState(
    initialError
      ? "We couldn’t sign you in with Google. Use the email activated after your payment, or sign in with your password."
      : "",
  );
  const [showPassword, setShowPassword] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPending("password");
    const data = new FormData(event.currentTarget);
    try {
      const result = await authClient.signIn.email({
        email: String(data.get("email") || "").trim(),
        password: String(data.get("password") || ""),
        callbackURL: "/dashboard",
      });
      if (result.error) {
        setError("We couldn’t sign you in. Check the email and password provided after your payment.");
        setPending(null);
        return;
      }
      window.location.assign("/dashboard");
    } catch {
      setError("We couldn’t connect. Please try again in a moment.");
      setPending(null);
    }
  }

  async function google() {
    setError("");
    setPending("google");
    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: process.env.NEXT_PUBLIC_NEON_AUTH_ENABLED === "true" ? "/auth/complete" : "/dashboard",
        errorCallbackURL: "/sign-in?error=google",
      });
      if (result.error) {
        setError("Google sign-in is unavailable. Use your email and password, or contact AC.");
        setPending(null);
      }
    } catch {
      setError("We couldn’t connect to Google. Please try again.");
      setPending(null);
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="flex gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm leading-relaxed text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {error}
        </div>
      )}
      {googleEnabled && (
        <>
          <Button type="button" variant="outline" className="h-11 w-full bg-card" onClick={google} disabled={pending !== null}>
            {pending === "google" ? <LoaderCircle className="animate-spin" /> : <GoogleIcon />}
            Continue with Google
          </Button>
          <div className="flex items-center gap-4">
            <span className="h-px flex-1 bg-border" />
            <span className="text-xs text-muted-foreground">or use your password</span>
            <span className="h-px flex-1 bg-border" />
          </div>
        </>
      )}
      <form onSubmit={submit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
            disabled={pending !== null}
          />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-4">
            <Label htmlFor="password">Password</Label>
            <Link href="/account-help" className="text-xs text-muted-foreground transition-colors hover:text-foreground">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              className="pr-12"
              placeholder="Your AC password"
              disabled={pending !== null}
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-r-lg text-muted-foreground hover:text-foreground"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </div>
        <Button type="submit" className="h-11 w-full" disabled={pending !== null}>
          {pending === "password" ? <LoaderCircle className="animate-spin" /> : <LockKeyhole />}
          Sign in
        </Button>
      </form>
      <p className="text-center text-sm leading-relaxed text-muted-foreground">
        New to AC?{" "}
        <Link href="/membership" className="font-medium text-primary hover:underline">
          Explore membership
        </Link>
      </p>
    </div>
  );
}
