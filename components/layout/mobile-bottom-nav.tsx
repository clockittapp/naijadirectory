"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Compass, Plus, Rocket, User } from "lucide-react";
import { cn } from "@/lib/utils";

export function MobileBottomNav() {
  const pathname = usePathname();

  const items = [
    { href: "/", label: "Home", icon: Home },
    { href: "/explore", label: "Explore", icon: Compass },
    { href: "/dashboard/products/new", label: "Submit", icon: Plus, accent: true },
    { href: "/launches", label: "Launches", icon: Rocket },
    { href: "/dashboard", label: "Profile", icon: User },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 inset-x-0 z-50 border-t border-border-subtle bg-surface/95 backdrop-blur-md shadow-[0_-8px_30px_rgba(13,17,14,0.06)] md:hidden"
    >
      <div className="mx-auto flex h-16 max-w-md items-center justify-around px-2">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          if (item.accent) {
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex flex-col items-center justify-center -mt-6"
                aria-label={item.label}
              >
                <span className="flex h-13 w-13 items-center justify-center rounded-full bg-obsidian text-white shadow-[0_8px_20px_rgba(13,17,14,0.28)] ring-4 ring-surface-muted transition-transform active:scale-95">
                  <Icon className="h-5 w-5" />
                </span>
              </Link>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 px-3 py-1.5 rounded-2xl text-[11px] font-medium transition-colors",
                isActive ? "text-ink font-semibold" : "text-ink-muted"
              )}
            >
              <Icon
                className={cn(
                  "h-5 w-5 transition-colors",
                  isActive ? "text-emerald-deep" : "text-ink-muted"
                )}
              />
              {isActive && (
                <span className="h-1 w-1 rounded-full bg-emerald-deep" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
