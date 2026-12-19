import Link from "next/link";
import { Compass, Rocket, Users, Plus, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { SessionContext } from "@/modules/authentication/service";
import { canAccessAdmin } from "@/lib/permissions/roles";

interface SiteHeaderProps {
  session?: SessionContext | null;
}

export function SiteHeader({ session }: SiteHeaderProps) {
  const isAdmin = canAccessAdmin(session?.profile?.role);

  return (
    <header className="sticky top-0 z-40 border-b border-border-subtle bg-canvas/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5 group">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-deep text-citron font-display font-bold text-base shadow-xs transition-transform group-hover:scale-105"
            >
              N
            </span>
            <div className="flex flex-col">
              <span className="font-display text-base font-bold tracking-tight text-ink leading-none">
                NaijaDirectory
              </span>
              <span className="text-[10px] font-medium text-ink-muted tracking-wide uppercase mt-0.5">
                Nigerian SaaS &amp; Tech
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
            <Link
              href="/explore"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors"
            >
              <Compass className="h-4 w-4" />
              Explore
            </Link>
            <Link
              href="/launches"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors"
            >
              <Rocket className="h-4 w-4" />
              Launches
            </Link>
            <Link
              href="/founders"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors"
            >
              <Users className="h-4 w-4" />
              Founders
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <Badge variant="emerald" className="hidden sm:inline-flex">
            Free at Launch
          </Badge>

          <Link
            href="/dashboard/products/new"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-citron px-3.5 py-2 text-xs font-semibold text-ink hover:bg-citron-hover transition-colors shadow-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Submit Product
          </Link>

          {session ? (
            <div className="flex items-center gap-2">
              {isAdmin && (
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-xs font-medium text-emerald-deep hover:bg-surface-muted transition-colors"
                >
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Admin
                </Link>
              )}
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-deep px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-forest transition-colors"
              >
                Dashboard
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/auth/sign-in"
                className="inline-flex items-center rounded-xl px-3 py-2 text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-muted transition-colors"
              >
                Sign in
              </Link>
              <Link
                href="/auth/sign-up"
                className="inline-flex items-center rounded-xl bg-emerald-deep px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-forest transition-colors"
              >
                Create Account
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

