"use client";
import { useState } from "react";
import { LogOut, LoaderCircle } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";

export function SignOut({ compact = false }: { compact?: boolean }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  async function logout() {
    setPending(true);
    setError(false);
    try {
      const result = await authClient.signOut();
      if (result.error) throw new Error("Sign out failed");
      window.location.assign("/sign-in");
    } catch {
      setError(true);
      setPending(false);
    }
  }
  return (
    <div>
      <Button
        type="button"
        variant="ghost"
        size={compact ? "icon" : "default"}
        className={compact ? "" : "w-full justify-start"}
        onClick={logout}
        disabled={pending}
        aria-label="Sign out"
      >
        {pending ? <LoaderCircle className="animate-spin" /> : <LogOut />}
        {!compact && "Sign out"}
      </Button>
      {error && (
        <p role="alert" className="mt-1 text-xs text-destructive">
          Couldn’t sign out. Try again.
        </p>
      )}
    </div>
  );
}
