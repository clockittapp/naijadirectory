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
      className="fixed bottom-0 inset-x-0 z-50 border-t border-border-subtle bg-surface/95 backdrop-blur-md md:hidden"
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
                className="flex flex-col items-center justify-center -mt-4"
                aria-label={item.label}
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-deep text-citron shadow-md border-4 border-canvas">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="text-[10px] font-semibold text-emerald-deep mt-0.5">
                  {item.label}
                </span>
              </Link>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-xl text-[11px] font-medium transition-colors",
                isActive ? "text-emerald-deep font-semibold" : "text-ink-muted"
              )}
            >
              <Icon className={cn("h-5 w-5", isActive && "text-emerald-deep")} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

