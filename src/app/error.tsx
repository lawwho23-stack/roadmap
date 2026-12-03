"use client";
import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto flex min-h-[65vh] max-w-lg flex-col items-center justify-center px-6 text-center">
      <div className="glass-panel flex w-full flex-col items-center rounded-2xl p-8 sm:p-10">
        <span className="mb-5 grid size-12 place-items-center rounded-xl border border-destructive/25 bg-destructive/10 text-destructive">
          <AlertCircle className="size-6" aria-hidden="true" />
        </span>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Something interrupted this page</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          We couldn’t load this part of AC. Try again in a moment, or return to the home page.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button onClick={reset}>Try again</Button>
          <Button asChild variant="outline">
            <Link href="/">AC home</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
