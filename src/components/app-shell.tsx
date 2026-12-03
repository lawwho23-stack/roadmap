"use client";
import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as Dialog from "@radix-ui/react-dialog";
import { Bookmark, BookOpen, LayoutDashboard, Library, Menu, Settings2, ShieldCheck, X } from "lucide-react";
import { Logo } from "@/components/logo";
import { SignOut } from "@/components/sign-out";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const navigation = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/roadmaps", label: "Learning roadmaps", icon: BookOpen },
  { href: "/library", label: "Resource library", icon: Library },
  { href: "/bookmarks", label: "Bookmarks", icon: Bookmark },
];

export function AppShell({
  children,
  user,
  membershipLabel,
}: {
  children: ReactNode;
  user: { name: string; email: string; role?: string | null };
  membershipLabel?: string;
}) {
  const pathname = usePathname();
  const isAdmin = user.role?.split(",").includes("admin");
  const initials = (user.name || user.email)
    .split(/[\s@]+/)
    .slice(0, 2)
    .map(part => part[0])
    .join("")
    .toUpperCase();
  const current =
    [...navigation, { href: "/account", label: "Account" }, { href: "/admin", label: "Administration" }].find(item =>
      pathname.startsWith(item.href),
    )?.label || "Workspace";

  function links(mobile = false) {
    return (
      <div className="flex h-full flex-col">
        <div className="border-b border-border px-5 py-5">
          <Logo href="/dashboard" />
        </div>
        <div className="px-3.5 pt-5">
          <p className="mb-2 px-3 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
            Navigation
          </p>
          <nav aria-label="Main navigation" className="space-y-1">
            {navigation.map(({ href, label, icon: Icon }) => {
              const active =
                pathname === href || pathname.startsWith(href + "/") || (href === "/library" && pathname.startsWith("/resources/"));
              const link = (
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                    active
                      ? "border border-primary/20 bg-mint-soft font-medium text-primary"
                      : "border border-transparent text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                  {label}
                </Link>
              );
              return mobile ? (
                <Dialog.Close asChild key={href}>
                  {link}
                </Dialog.Close>
              ) : (
                <div key={href}>{link}</div>
              );
            })}
          </nav>
          {isAdmin && (
            <div className="mt-6 border-t border-border pt-5">
              <p className="mb-2 px-3 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Curator CMS
              </p>
              <Link
                href="/admin"
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
                  pathname.startsWith("/admin")
                    ? "border border-indigo/25 bg-indigo-soft font-medium text-indigo"
                    : "border border-transparent text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                )}
              >
                <ShieldCheck className="size-4" aria-hidden="true" />
                Administration
              </Link>
            </div>
          )}
        </div>
        <div className="mt-auto space-y-2.5 border-t border-border p-3.5">
          <Link
            href="/account"
            className="flex items-center gap-3 rounded-lg border border-transparent px-2.5 py-2 transition-colors hover:border-border hover:bg-accent/50"
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-indigo/25 bg-indigo-soft font-mono text-xs font-semibold text-indigo">
              {initials}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-foreground">{user.name || "AC member"}</span>
              <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
            </span>
            <Settings2 className="ml-auto size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </Link>
          <SignOut />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <a
        href="#main-content"
        className="sr-only z-50 rounded-lg bg-primary px-4 py-3 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-border bg-surface/90 backdrop-blur-md lg:block">
        {links()}
      </aside>
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-border bg-background/80 backdrop-blur-md">
          <div className="flex h-16 items-center justify-between gap-4 px-5 sm:px-8 lg:px-10">
            <div className="flex items-center gap-3">
              <Dialog.Root>
                <Dialog.Trigger asChild>
                  <Button variant="ghost" size="icon" className="-ml-2 lg:hidden" aria-label="Open navigation">
                    <Menu />
                  </Button>
                </Dialog.Trigger>
                <Dialog.Portal>
                  <Dialog.Overlay className="fixed inset-0 z-40 bg-slate-950/70 backdrop-blur-xs" />
                  <Dialog.Content className="fixed inset-y-0 left-0 z-50 w-[min(85vw,288px)] overflow-y-auto border-r border-border bg-surface shadow-2xl">
                    <Dialog.Title className="sr-only">AC navigation</Dialog.Title>
                    <Dialog.Description className="sr-only">Navigate your learning workspace and account.</Dialog.Description>
                    <Dialog.Close asChild>
                      <Button variant="ghost" size="icon" className="absolute top-4 right-3" aria-label="Close navigation">
                        <X />
                      </Button>
                    </Dialog.Close>
                    {links(true)}
                  </Dialog.Content>
                </Dialog.Portal>
              </Dialog.Root>
              <span className="hidden font-mono text-xs uppercase tracking-wider text-muted-foreground sm:inline">
                Workspace
              </span>
              <span className="hidden text-border sm:inline" aria-hidden="true">
                /
              </span>
              <span className="text-sm font-medium text-foreground">{current}</span>
            </div>
            <div className="flex items-center gap-2.5">
              {membershipLabel && (
                <span className="hidden rounded-md border border-border bg-card px-2.5 py-1 font-mono text-[11px] font-medium text-muted-foreground sm:inline-flex">
                  {membershipLabel}
                </span>
              )}
              <ThemeToggle />
            </div>
          </div>
        </header>
        <main id="main-content" className="mx-auto w-full max-w-[1240px] px-5 py-8 sm:px-8 sm:py-10 lg:px-10">
          {children}
        </main>
      </div>
    </div>
  );
}
