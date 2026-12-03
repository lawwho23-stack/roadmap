import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-6 py-12 text-center">
      <div className="glass-panel flex w-full flex-col items-center rounded-2xl p-8 sm:p-10">
        <span className="mb-5 grid size-12 place-items-center rounded-xl border border-indigo/25 bg-indigo-soft text-indigo">
          <Compass className="size-6" aria-hidden="true" />
        </span>
        <p className="eyebrow">Page not found</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground">
          This path doesn’t lead anywhere.
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          The page may have moved or may no longer be available. You can return home or continue from your workspace.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href="/dashboard">Open workspace</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/">AC home</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
