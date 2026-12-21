"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Inbox,
  PackageCheck,
  MessageSquareText,
  Users,
  Tags,
  Star,
  Rocket,
  BarChart3,
  Bell,
  FileEdit,
  Settings,
  ScrollText,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Plus,
  ChevronRight,
  LogOut,
  ExternalLink,
  Menu,
  X,
  Flag,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Badge } from "@/components/ui/badge";
import { ToastProvider } from "@/components/admin/toast";
import { cn } from "@/lib/utils";
import type { AdminPermission, Profile } from "@/types/domain";
import { hasAdminPermission } from "@/lib/permissions/roles";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  permission: AdminPermission;
  badgeCount?: number;
}

interface SearchHit {
  type: "product" | "submission" | "user" | "review";
  id: string;
  title: string;
  subtitle: string;
  href: string;
}

export interface AdminShellProps {
  profile: Profile | null;
  email: string | null;
  permissionOverrides?: Partial<Record<AdminPermission, boolean>> | null;
  pendingSubmissionsCount?: number;
  unreadNotificationsCount?: number;
  openReportsCount?: number;
  children: React.ReactNode;
}

const ROUTE_LABELS: Record<string, string> = {
  admin: "Overview",
  submissions: "Product Submissions",
  products: "Published Products",
  reviews: "Product Reviews",
  users: "Founders & Users",
  categories: "Categories & Tags",
  featured: "Featured Products",
  launches: "Launch Management",
  analytics: "Reports & Analytics",
  reports: "Abuse Reports",
  notifications: "Notifications",
  content: "Website Content",
  settings: "Settings",
  logs: "Admin Activity Logs",
};

export function AdminShell({
  profile,
  email,
  permissionOverrides,
  pendingSubmissionsCount = 0,
  unreadNotificationsCount = 0,
  openReportsCount = 0,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [quickMenuOpen, setQuickMenuOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [searchResults, setSearchResults] = React.useState<SearchHit[]>([]);
  const [searching, setSearching] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);

  const role = profile?.role;

  const navItems: NavItem[] = [
    {
      label: "Overview",
      href: "/admin",
      icon: LayoutDashboard,
      permission: "view_overview",
    },
    {
      label: "Product Submissions",
      href: "/admin/submissions",
      icon: Inbox,
      permission: "manage_submissions",
      badgeCount: pendingSubmissionsCount,
    },
    {
      label: "Published Products",
      href: "/admin/products",
      icon: PackageCheck,
      permission: "manage_products",
    },
    {
      label: "Product Reviews",
      href: "/admin/reviews",
      icon: MessageSquareText,
      permission: "moderate_reviews",
    },
    {
      label: "Founders & Users",
      href: "/admin/users",
      icon: Users,
      permission: "manage_users",
    },
    {
      label: "Categories & Tags",
      href: "/admin/categories",
      icon: Tags,
      permission: "manage_categories",
    },
    {
      label: "Featured Products",
      href: "/admin/featured",
      icon: Star,
      permission: "manage_featured",
    },
    {
      label: "Launch Management",
      href: "/admin/launches",
      icon: Rocket,
      permission: "manage_launches",
    },
    {
      label: "Reports & Analytics",
      href: "/admin/analytics",
      icon: BarChart3,
      permission: "view_analytics",
    },
    {
      label: "Abuse Reports",
      href: "/admin/reports",
      icon: Flag,
      permission: "moderate_reviews",
      badgeCount: openReportsCount,
    },
    {
      label: "Notifications",
      href: "/admin/notifications",
      icon: Bell,
      permission: "manage_notifications",
      badgeCount: unreadNotificationsCount,
    },
    {
      label: "Website Content",
      href: "/admin/content",
      icon: FileEdit,
      permission: "manage_content",
    },
    {
      label: "Settings",
      href: "/admin/settings",
      icon: Settings,
      permission: "manage_settings",
    },
    {
      label: "Admin Activity Logs",
      href: "/admin/logs",
      icon: ScrollText,
      permission: "view_logs",
    },
  ];

  const visibleNavItems = navItems.filter((item) =>
    hasAdminPermission(role, item.permission, permissionOverrides)
  );

  // Dynamic breadcrumbs
  const segments = pathname.split("/").filter(Boolean);
  const breadcrumbs = segments.map((seg, idx) => {
    const href = "/" + segments.slice(0, idx + 1).join("/");
    const label =
      ROUTE_LABELS[seg] ??
      (seg.length > 20 ? `${seg.slice(0, 8)}...` : seg);
    return { href, label };
  });

  // Global search handler
  React.useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `/api/admin/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        if (res.ok) {
          const data = (await res.json()) as { results?: SearchHit[] };
          setSearchResults(data.results ?? []);
        }
      } catch {
        // Ignore aborted fetches
      } finally {
        setSearching(false);
      }
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  const isNavActive = (href: string) => {
    if (href === "/admin") return pathname === "/admin";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-surface border-r border-border-subtle">
      {/* Top logo & collapse toggle */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-border-subtle">
        <Link href="/admin" className="flex items-center gap-2 min-w-0">
          <BrandLogo
            size="sm"
            showText={isMobile || !collapsed}
          />
        </Link>
        {!isMobile ? (
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className="rounded-xl p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink cursor-pointer"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-xl p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Navigation list */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-1">
        {visibleNavItems.map((item) => {
          const Icon = item.icon;
          const active = isNavActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              title={collapsed && !isMobile ? item.label : undefined}
              className={cn(
                "flex items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors",
                active
                  ? "bg-emerald-deep text-white shadow-xs"
                  : "text-ink-muted hover:bg-surface-muted hover:text-ink"
              )}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="h-4 w-4 shrink-0" />
                {(isMobile || !collapsed) && (
                  <span className="truncate">{item.label}</span>
                )}
              </span>
              {(isMobile || !collapsed) &&
                typeof item.badgeCount === "number" &&
                item.badgeCount > 0 && (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                      active
                        ? "bg-white/20 text-white"
                        : "bg-emerald-soft text-emerald-deep"
                    )}
                  >
                    {item.badgeCount}
                  </span>
                )}
            </Link>
          );
        })}
      </nav>

      {/* Bottom admin profile / account menu */}
      <div className="border-t border-border-subtle p-3 space-y-2">
        <div
          className={cn(
            "flex items-center gap-2.5 rounded-2xl bg-canvas p-2.5",
            collapsed && !isMobile && "justify-center"
          )}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-deep text-xs font-bold text-white uppercase">
            {(profile?.display_name ?? email ?? "A").slice(0, 1)}
          </div>
          {(isMobile || !collapsed) && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-ink">
                {profile?.display_name ?? "Administrator"}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <Badge variant="emerald" className="px-1.5 py-0 text-[10px] uppercase">
                  {role?.replace("_", " ") ?? "admin"}
                </Badge>
              </div>
            </div>
          )}
        </div>

        {(isMobile || !collapsed) && (
          <div className="flex items-center justify-between gap-1 px-1">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-muted hover:text-ink"
            >
              <ExternalLink className="h-3 w-3" />
              Public Site
            </Link>
            <form action="/auth/sign-out" method="post">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-muted hover:text-ink"
              >
                <LogOut className="h-3 w-3" />
                Exit Admin
              </Link>
            </form>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <ToastProvider>
      <div className="min-h-screen bg-canvas text-ink flex">
        {/* Desktop Sidebar */}
        <aside
          className={cn(
            "hidden lg:block shrink-0 transition-all duration-200 sticky top-0 h-screen",
            collapsed ? "w-[72px]" : "w-64"
          )}
        >
          {renderSidebarContent(false)}
        </aside>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-obsidian/50 backdrop-blur-xs"
              onClick={() => setMobileOpen(false)}
            />
            <div className="relative z-10 w-64 max-w-[80vw] h-full">
              {renderSidebarContent(true)}
            </div>
          </div>
        )}

        {/* Main Column */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Top Navigation Bar */}
          <header className="sticky top-0 z-30 h-16 border-b border-border-subtle bg-surface/95 backdrop-blur-xs px-4 sm:px-6 flex items-center justify-between gap-3">
            {/* Left: Mobile toggle + Breadcrumbs */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden rounded-xl p-2 text-ink-muted hover:bg-surface-muted hover:text-ink cursor-pointer"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>

              <nav
                aria-label="Breadcrumb"
                className="hidden sm:flex items-center gap-1.5 text-xs text-ink-muted min-w-0"
              >
                {breadcrumbs.map((crumb, index) => (
                  <React.Fragment key={crumb.href}>
                    {index > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0" />}
                    <Link
                      href={crumb.href}
                      className={cn(
                        "truncate hover:text-ink transition-colors",
                        index === breadcrumbs.length - 1
                          ? "font-semibold text-ink"
                          : "text-ink-muted"
                      )}
                    >
                      {crumb.label}
                    </Link>
                  </React.Fragment>
                ))}
              </nav>
            </div>

            {/* Right: Global Search, Quick Actions, Notifications, Profile */}
            <div className="flex items-center gap-2.5">
              {/* Global Search */}
              <div className="relative w-44 sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-muted" />
                <input
                  type="search"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  placeholder="Search products, users..."
                  className="h-9 w-full rounded-full border border-border-subtle bg-canvas pl-8 pr-3 text-xs text-ink placeholder:text-ink-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-deep"
                />
                {searchOpen && searchQuery.trim().length >= 2 && (
                  <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-2xl border border-border-subtle bg-surface p-2 shadow-xl z-40">
                    {searching ? (
                      <p className="p-3 text-xs text-ink-muted">Searching...</p>
                    ) : searchResults.length === 0 ? (
                      <p className="p-3 text-xs text-ink-muted">
                        No matching records found.
                      </p>
                    ) : (
                      <div className="max-h-72 overflow-y-auto divide-y divide-border-subtle">
                        {searchResults.map((hit) => (
                          <button
                            key={`${hit.type}-${hit.id}`}
                            type="button"
                            onMouseDown={() => {
                              router.push(hit.href);
                              setSearchOpen(false);
                              setSearchQuery("");
                            }}
                            className="w-full text-left px-3 py-2 hover:bg-surface-muted rounded-xl transition-colors cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-ink truncate">
                                {hit.title}
                              </span>
                              <Badge variant="default" className="text-[10px] capitalize">
                                {hit.type}
                              </Badge>
                            </div>
                            <p className="text-[11px] text-ink-muted truncate">
                              {hit.subtitle}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Quick Actions */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setQuickMenuOpen((prev) => !prev)}
                  onBlur={() => setTimeout(() => setQuickMenuOpen(false), 180)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-emerald-deep px-3.5 text-xs font-semibold text-white hover:bg-emerald-forest transition-colors cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Quick Action</span>
                </button>
                {quickMenuOpen && (
                  <div className="absolute right-0 mt-2 w-52 rounded-2xl border border-border-subtle bg-surface p-1.5 shadow-xl z-40">
                    <Link
                      href="/admin/submissions?status=pending"
                      className="block rounded-xl px-3 py-2 text-xs font-medium text-ink hover:bg-surface-muted"
                    >
                      Review Pending Queue
                    </Link>
                    <Link
                      href="/admin/featured"
                      className="block rounded-xl px-3 py-2 text-xs font-medium text-ink hover:bg-surface-muted"
                    >
                      Feature a Product
                    </Link>
                    <Link
                      href="/admin/categories"
                      className="block rounded-xl px-3 py-2 text-xs font-medium text-ink hover:bg-surface-muted"
                    >
                      Manage Categories &amp; Tags
                    </Link>
                    <Link
                      href="/admin/analytics"
                      className="block rounded-xl px-3 py-2 text-xs font-medium text-ink hover:bg-surface-muted"
                    >
                      Export Analytics CSV
                    </Link>
                  </div>
                )}
              </div>

              {/* Notifications Icon */}
              <Link
                href="/admin/notifications"
                className="relative flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-canvas text-ink-muted hover:text-ink hover:bg-surface-muted"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadNotificationsCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-deep px-1 text-[10px] font-bold text-white">
                    {unreadNotificationsCount > 99
                      ? "99+"
                      : unreadNotificationsCount}
                  </span>
                )}
              </Link>

              {/* Profile link */}
              <Link
                href="/admin/settings"
                className="hidden sm:flex items-center gap-2 rounded-full border border-border-subtle bg-canvas pl-1.5 pr-3 py-1 hover:bg-surface-muted"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-obsidian text-[11px] font-bold text-white uppercase">
                  {(profile?.display_name ?? email ?? "A").slice(0, 1)}
                </span>
                <span className="text-xs font-medium text-ink max-w-[100px] truncate">
                  {profile?.display_name ?? "Admin"}
                </span>
              </Link>
            </div>
          </header>

          {/* Main Content Area */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
            {children}
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}

"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Inbox,
  PackageCheck,
  MessageSquareText,
  Users,
  Tags,
  Sparkles,
  Rocket,
  BarChart3,
  Bell,
  FileEdit,
  Settings,
  ScrollText,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Plus,
  ChevronRight,
  LogOut,
  ExternalLink,
  Menu,
  X,
  Flag,
} from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Badge } from "@/components/ui/badge";
import { ToastProvider } from "@/components/admin/toast";
import { cn } from "@/lib/utils";
import type { AdminPermission, Profile } from "@/types/domain";
import { hasAdminPermission } from "@/lib/permissions/roles";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  permission: AdminPermission;
  badgeCount?: number;
}

interface SearchHit {
  type: "product" | "submission" | "user" | "review";
  id: string;
  title: string;
  subtitle: string;
  href: string;
}

export interface AdminShellProps {
  profile: Profile | null;
  email: string | null;
  permissionOverrides?: Partial<Record<AdminPermission, boolean>> | null;
  pendingSubmissionsCount?: number;
  unreadNotificationsCount?: number;
  openReportsCount?: number;
  children: React.ReactNode;
}

const ROUTE_LABELS: Record<string, string> = {
  admin: "Overview",
  submissions: "Product Submissions",
  products: "Published Products",
  reviews: "Product Reviews",
  users: "Founders & Users",
  categories: "Categories & Tags",
  featured: "Featured Products",
  launches: "Launch Management",
  analytics: "Reports & Analytics",
  reports: "Abuse Reports",
  notifications: "Notifications",
  content: "Website Content",
  settings: "Settings",
  logs: "Admin Activity Logs",
};

export function AdminShell({
  profile,
  email,
  permissionOverrides,
  pendingSubmissionsCount = 0,
  unreadNotificationsCount = 0,
  openReportsCount = 0,
  children,
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [quickMenuOpen, setQuickMenuOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [searchResults, setSearchResults] = React.useState<SearchHit[]>([]);
  const [searching, setSearching] = React.useState(false);
  const [searchOpen, setSearchOpen] = React.useState(false);

  const role = profile?.role;

  const navItems: NavItem[] = [
    {
      label: "Overview",
      href: "/admin",
      icon: LayoutDashboard,
      permission: "view_overview",
    },
    {
      label: "Product Submissions",
      href: "/admin/submissions",
      icon: Inbox,
      permission: "manage_submissions",
      badgeCount: pendingSubmissionsCount,
    },
    {
      label: "Published Products",
      href: "/admin/products",
      icon: PackageCheck,
      permission: "manage_products",
    },
    {
      label: "Product Reviews",
      href: "/admin/reviews",
      icon: MessageSquareText,
      permission: "moderate_reviews",
    },
    {
      label: "Founders & Users",
      href: "/admin/users",
      icon: Users,
      permission: "manage_users",
    },
    {
      label: "Categories & Tags",
      href: "/admin/categories",
      icon: Tags,
      permission: "manage_categories",
    },
    {
      label: "Featured Products",
      href: "/admin/featured",
      icon: Sparkles,
      permission: "manage_featured",
    },
    {
      label: "Launch Management",
      href: "/admin/launches",
      icon: Rocket,
      permission: "manage_launches",
    },
    {
      label: "Reports & Analytics",
      href: "/admin/analytics",
      icon: BarChart3,
      permission: "view_analytics",
    },
    {
      label: "Abuse Reports",
      href: "/admin/reports",
      icon: Flag,
      permission: "moderate_reviews",
      badgeCount: openReportsCount,
    },
    {
      label: "Notifications",
      href: "/admin/notifications",
      icon: Bell,
      permission: "manage_notifications",
      badgeCount: unreadNotificationsCount,
    },
    {
      label: "Website Content",
      href: "/admin/content",
      icon: FileEdit,
      permission: "manage_content",
    },
    {
      label: "Settings",
      href: "/admin/settings",
      icon: Settings,
      permission: "manage_settings",
    },
    {
      label: "Admin Activity Logs",
      href: "/admin/logs",
      icon: ScrollText,
      permission: "view_logs",
    },
  ];

  const visibleNavItems = navItems.filter((item) =>
    hasAdminPermission(role, item.permission, permissionOverrides)
  );

  const segments = pathname.split("/").filter(Boolean);
  const breadcrumbs = segments.map((seg, idx) => {
    const href = "/" + segments.slice(0, idx + 1).join("/");
    const label =
      ROUTE_LABELS[seg] ??
      (seg.length > 20 ? `${seg.slice(0, 8)}...` : seg);
    return { href, label };
  });

  React.useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `/api/admin/search?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        if (res.ok) {
          const data = (await res.json()) as { results?: SearchHit[] };
          setSearchResults(data.results ?? []);
        }
      } catch {
        // Ignore aborted fetches
      } finally {
        setSearching(false);
      }
    }, 220);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  const isNavActive = (href: string) => {
    if (href === "/admin") return pathname === "/admin";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-surface border-r border-border-subtle">
      <div className="flex h-16 items-center justify-between px-4 border-b border-border-subtle">
        <Link href="/admin" className="flex items-center gap-2 min-w-0">
          <BrandLogo size="sm" showText={isMobile || !collapsed} />
        </Link>
        {!isMobile ? (
          <button
            type="button"
            onClick={() => setCollapsed((prev) => !prev)}
            className="rounded-xl p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink cursor-pointer"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-xl p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-1">
        {visibleNavItems.map((item) => {
          const Icon = item.icon;
          const active = isNavActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              title={collapsed && !isMobile ? item.label : undefined}
              className={cn(
                "flex items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors",
                active
                  ? "bg-emerald-deep text-white shadow-xs"
                  : "text-ink-muted hover:bg-surface-muted hover:text-ink"
              )}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="h-4 w-4 shrink-0" />
                {(isMobile || !collapsed) && (
                  <span className="truncate">{item.label}</span>
                )}
              </span>
              {(isMobile || !collapsed) &&
                typeof item.badgeCount === "number" &&
                item.badgeCount > 0 && (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                      active
                        ? "bg-white/20 text-white"
                        : "bg-emerald-soft text-emerald-deep"
                    )}
                  >
                    {item.badgeCount}
                  </span>
                )}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border-subtle p-3 space-y-2">
        <div
          className={cn(
            "flex items-center gap-2.5 rounded-2xl bg-canvas p-2.5",
            collapsed && !isMobile && "justify-center"
          )}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-deep text-xs font-bold text-white uppercase">
            {(profile?.display_name ?? email ?? "A").slice(0, 1)}
          </div>
          {(isMobile || !collapsed) && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-ink">
                {profile?.display_name ?? "Administrator"}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <Badge variant="emerald" className="px-1.5 py-0 text-[10px] uppercase">
                  {role?.replace("_", " ") ?? "admin"}
                </Badge>
              </div>
            </div>
          )}
        </div>

        {(isMobile || !collapsed) && (
          <div className="flex items-center justify-between gap-1 px-1">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-muted hover:text-ink"
            >
              <ExternalLink className="h-3 w-3" />
              Public Site
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-muted hover:text-ink"
            >
              <LogOut className="h-3 w-3" />
              Exit Admin
            </Link>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <ToastProvider>
      <div className="min-h-screen bg-canvas text-ink flex">
        <aside
          className={cn(
            "hidden lg:block shrink-0 transition-all duration-200 sticky top-0 h-screen",
            collapsed ? "w-[72px]" : "w-64"
          )}
        >
          {renderSidebarContent(false)}
        </aside>

        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-obsidian/50 backdrop-blur-xs"
              onClick={() => setMobileOpen(false)}
            />
            <div className="relative z-10 w-64 max-w-[80vw] h-full">
              {renderSidebarContent(true)}
            </div>
          </div>
        )}

        <div className="flex-1 min-w-0 flex flex-col">
          <header className="sticky top-0 z-30 h-16 border-b border-border-subtle bg-surface/95 backdrop-blur-xs px-4 sm:px-6 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden rounded-xl p-2 text-ink-muted hover:bg-surface-muted hover:text-ink cursor-pointer"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>

              <nav
                aria-label="Breadcrumb"
                className="hidden sm:flex items-center gap-1.5 text-xs text-ink-muted min-w-0"
              >
                {breadcrumbs.map((crumb, index) => (
                  <React.Fragment key={crumb.href}>
                    {index > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0" />}
                    <Link
                      href={crumb.href}
                      className={cn(
                        "truncate hover:text-ink transition-colors",
                        index === breadcrumbs.length - 1
                          ? "font-semibold text-ink"
                          : "text-ink-muted"
                      )}
                    >
                      {crumb.label}
                    </Link>
                  </React.Fragment>
                ))}
              </nav>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="relative w-44 sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-ink-muted" />
                <input
                  type="search"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  placeholder="Search products, users..."
                  className="h-9 w-full rounded-full border border-border-subtle bg-canvas pl-8 pr-3 text-xs text-ink placeholder:text-ink-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-deep"
                />
                {searchOpen && searchQuery.trim().length >= 2 && (
                  <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-2xl border border-border-subtle bg-surface p-2 shadow-xl z-40">
                    {searching ? (
                      <p className="p-3 text-xs text-ink-muted">Searching...</p>
                    ) : searchResults.length === 0 ? (
                      <p className="p-3 text-xs text-ink-muted">
                        No matching records found.
                      </p>
                    ) : (
                      <div className="max-h-72 overflow-y-auto divide-y divide-border-subtle">
                        {searchResults.map((hit) => (
                          <button
                            key={`${hit.type}-${hit.id}`}
                            type="button"
                            onMouseDown={() => {
                              router.push(hit.href);
                              setSearchOpen(false);
                              setSearchQuery("");
                            }}
                            className="w-full text-left px-3 py-2 hover:bg-surface-muted rounded-xl transition-colors cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-ink truncate">
                                {hit.title}
                              </span>
                              <Badge variant="default" className="text-[10px] capitalize">
                                {hit.type}
                              </Badge>
                            </div>
                            <p className="text-[11px] text-ink-muted truncate">
                              {hit.subtitle}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setQuickMenuOpen((prev) => !prev)}
                  onBlur={() => setTimeout(() => setQuickMenuOpen(false), 180)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-emerald-deep px-3.5 text-xs font-semibold text-white hover:bg-emerald-forest transition-colors cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Quick Action</span>
                </button>
                {quickMenuOpen && (
                  <div className="absolute right-0 mt-2 w-52 rounded-2xl border border-border-subtle bg-surface p-1.5 shadow-xl z-40">
                    <Link
                      href="/admin/submissions?status=pending"
                      className="block rounded-xl px-3 py-2 text-xs font-medium text-ink hover:bg-surface-muted"
                    >
                      Review Pending Queue
                    </Link>
                    <Link
                      href="/admin/featured"
                      className="block rounded-xl px-3 py-2 text-xs font-medium text-ink hover:bg-surface-muted"
                    >
                      Feature a Product
                    </Link>
                    <Link
                      href="/admin/categories"
                      className="block rounded-xl px-3 py-2 text-xs font-medium text-ink hover:bg-surface-muted"
                    >
                      Manage Categories &amp; Tags
                    </Link>
                    <Link
                      href="/admin/analytics"
                      className="block rounded-xl px-3 py-2 text-xs font-medium text-ink hover:bg-surface-muted"
                    >
                      Export Analytics CSV
                    </Link>
                  </div>
                )}
              </div>

              <Link
                href="/admin/notifications"
                className="relative flex h-9 w-9 items-center justify-center rounded-full border border-border-subtle bg-canvas text-ink-muted hover:text-ink hover:bg-surface-muted"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadNotificationsCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-deep px-1 text-[10px] font-bold text-white">
                    {unreadNotificationsCount > 99
                      ? "99+"
                      : unreadNotificationsCount}
                  </span>
                )}
              </Link>

              <Link
                href="/admin/settings"
                className="hidden sm:flex items-center gap-2 rounded-full border border-border-subtle bg-canvas pl-1.5 pr-3 py-1 hover:bg-surface-muted"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-obsidian text-[11px] font-bold text-white uppercase">
                  {(profile?.display_name ?? email ?? "A").slice(0, 1)}
                </span>
                <span className="text-xs font-medium text-ink max-w-[100px] truncate">
                  {profile?.display_name ?? "Admin"}
                </span>
              </Link>
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
            {children}
          </main>
        </div>
      </div>
    </ToastProvider>
  );
}
