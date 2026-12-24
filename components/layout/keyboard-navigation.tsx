"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CornerDownLeft, Keyboard, Search, X } from "lucide-react";

export interface NavShortcutItem {
  label: string;
  href: string;
  chord: string;
  description: string;
}

export const KEYBOARD_NAV_ITEMS: NavShortcutItem[] = [
  { label: "Home", href: "/", chord: "g h", description: "Go to homepage" },
  {
    label: "Explore Directory",
    href: "/explore",
    chord: "g e",
    description: "Browse and filter all products",
  },
  {
    label: "Founders",
    href: "/founders",
    chord: "g f",
    description: "Browse Nigerian founders & builders",
  },
  {
    label: "Categories",
    href: "/categories",
    chord: "g c",
    description: "Browse software categories",
  },
  {
    label: "Blog",
    href: "/blog",
    chord: "g b",
    description: "Read ecosystem articles and guides",
  },
  {
    label: "Collections",
    href: "/collections",
    chord: "g o",
    description: "View curated collections",
  },
  {
    label: "Launches",
    href: "/launches",
    chord: "g l",
    description: "Browse product launches",
  },
  {
    label: "Submit a Product",
    href: "/dashboard/products/new",
    chord: "g s",
    description: "Submit a new product for free",
  },
  {
    label: "My Profile",
    href: "/profile",
    chord: "g p",
    description: "Open your profile and settings",
  },
  {
    label: "Founder Analytics",
    href: "/dashboard/analytics",
    chord: "g a",
    description: "View product views, clicks, and traffic sources",
  },
  {
    label: "MCP Guide",
    href: "/mcp",
    chord: "g m",
    description: "Setup and product submission guide for MCP",
  },
];

export const GO_CHORD_MAP: Record<string, string> = {
  h: "/",
  e: "/explore",
  f: "/founders",
  c: "/categories",
  b: "/blog",
  o: "/collections",
  l: "/launches",
  s: "/dashboard/products/new",
  p: "/profile",
  m: "/mcp",
  a: "/dashboard/analytics",
};

export function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

export function filterNavItems(
  items: NavShortcutItem[],
  query: string
): NavShortcutItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return items;
  return items.filter(
    (item) =>
      item.label.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.href.toLowerCase().includes(q)
  );
}

export function KeyboardNavigation() {
  const router = useRouter();
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const [helpOpen, setHelpOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [activeIndex, setActiveIndex] = React.useState(0);

  const searchInputRef = React.useRef<HTMLInputElement>(null);
  const previousFocusRef = React.useRef<HTMLElement | null>(null);
  const pendingGoRef = React.useRef<number | null>(null);

  const filteredItems = React.useMemo(
    () => filterNavItems(KEYBOARD_NAV_ITEMS, query),
    [query]
  );

  const closeAll = React.useCallback(() => {
    setPaletteOpen(false);
    setHelpOpen(false);
    setQuery("");
    setActiveIndex(0);
    if (previousFocusRef.current) {
      previousFocusRef.current.focus();
      previousFocusRef.current = null;
    }
  }, []);

  const openPalette = React.useCallback(() => {
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    setHelpOpen(false);
    setQuery("");
    setActiveIndex(0);
    setPaletteOpen(true);
  }, []);

  const openHelp = React.useCallback(() => {
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    setPaletteOpen(false);
    setHelpOpen(true);
  }, []);

  React.useEffect(() => {
    if (paletteOpen) {
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }
  }, [paletteOpen]);

  React.useEffect(() => {
    const onOpenHelpEvent = () => openHelp();
    window.addEventListener("naijalaunches:open-shortcuts", onOpenHelpEvent);
    return () =>
      window.removeEventListener("naijalaunches:open-shortcuts", onOpenHelpEvent);
  }, [openHelp]);

  React.useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      // Cmd/Ctrl + K opens quick navigation & search palette
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (paletteOpen) {
          closeAll();
        } else {
          openPalette();
        }
        return;
      }

      if (e.key === "Escape") {
        if (paletteOpen || helpOpen) {
          e.preventDefault();
          closeAll();
        }
        return;
      }

      if (paletteOpen || helpOpen || isEditableElement(e.target)) {
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }

      // `/` focuses the page search input or opens the palette
      if (e.key === "/") {
        e.preventDefault();
        const pageSearch = document.querySelector<HTMLInputElement>(
          'main input[type="search"], form input[type="search"]'
        );
        if (pageSearch && pageSearch.offsetParent !== null) {
          pageSearch.focus();
        } else {
          openPalette();
        }
        return;
      }

      // `?` opens keyboard shortcuts help
      if (e.key === "?") {
        e.preventDefault();
        openHelp();
        return;
      }

      // `g` + <key> navigation chords
      const key = e.key.toLowerCase();
      if (pendingGoRef.current !== null) {
        window.clearTimeout(pendingGoRef.current);
        pendingGoRef.current = null;
        const target = GO_CHORD_MAP[key];
        if (target) {
          e.preventDefault();
          router.push(target);
        }
        return;
      }

      if (key === "g") {
        pendingGoRef.current = window.setTimeout(() => {
          pendingGoRef.current = null;
        }, 1000);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (pendingGoRef.current !== null) {
        window.clearTimeout(pendingGoRef.current);
      }
    };
  }, [paletteOpen, helpOpen, openPalette, openHelp, closeAll, router]);

  function handlePaletteKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) =>
        filteredItems.length === 0 ? 0 : (prev + 1) % filteredItems.length
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        filteredItems.length === 0
          ? 0
          : (prev - 1 + filteredItems.length) % filteredItems.length
      );
    } else if (e.key === "Home") {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActiveIndex(Math.max(filteredItems.length - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const selected = filteredItems[activeIndex];
      if (selected) {
        closeAll();
        router.push(selected.href);
      } else if (query.trim()) {
        const q = query.trim();
        closeAll();
        router.push(`/explore?q=${encodeURIComponent(q)}`);
      }
    }
  }

  return (
    <>
      {paletteOpen && (
        <div className="fixed inset-0 z-[90] flex items-start justify-center px-4 pt-20 sm:pt-24">
          <div
            className="fixed inset-0 bg-ink/35 backdrop-blur-xs"
            onClick={closeAll}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Quick keyboard navigation"
            onKeyDown={handlePaletteKeyDown}
            className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-border-subtle bg-surface shadow-xl"
          >
            <div className="flex items-center gap-2.5 border-b border-border-subtle px-4 py-3">
              <Search
                className="h-4 w-4 shrink-0 text-emerald-deep"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                placeholder="Jump to a page or press Enter to search products..."
                aria-label="Quick navigation and search"
                className="w-full bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
              />
              <button
                type="button"
                onClick={closeAll}
                aria-label="Close quick navigation"
                className="rounded-lg p-1 text-ink-muted hover:bg-surface-muted hover:text-ink cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <ul
              role="listbox"
              aria-label="Navigation destinations"
              className="max-h-72 overflow-y-auto divide-y divide-border-subtle/60 p-2"
            >
              {filteredItems.length > 0 ? (
                filteredItems.map((item, index) => {
                  const active = index === activeIndex;
                  return (
                    <li
                      key={item.href}
                      role="option"
                      aria-selected={active}
                    >
                      <button
                        type="button"
                        onMouseEnter={() => setActiveIndex(index)}
                        onClick={() => {
                          closeAll();
                          router.push(item.href);
                        }}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          active
                            ? "bg-emerald-soft text-emerald-deep"
                            : "text-ink hover:bg-surface-muted"
                        }`}
                      >
                        <div>
                          <p className="text-xs font-semibold">{item.label}</p>
                          <p className="text-[11px] text-ink-muted">
                            {item.description}
                          </p>
                        </div>
                        <kbd className="rounded-md border border-border-subtle bg-surface px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">
                          {item.chord}
                        </kbd>
                      </button>
                    </li>
                  );
                })
              ) : (
                <li className="px-3 py-4 text-center text-xs text-ink-muted">
                  Press{" "}
                  <kbd className="rounded border border-border-subtle bg-canvas px-1.5 py-0.5 font-mono text-[10px]">
                    Enter
                  </kbd>{" "}
                  to search products for &ldquo;{query.trim()}&rdquo;
                </li>
              )}
            </ul>

            <div className="flex items-center justify-between border-t border-border-subtle bg-canvas px-4 py-2 text-[11px] text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <CornerDownLeft className="h-3 w-3" aria-hidden="true" />
                Use ↑↓ to select, Enter to open
              </span>
              <span>Esc to close</span>
            </div>
          </div>
        </div>
      )}

      {helpOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center px-4">
          <div
            className="fixed inset-0 bg-ink/35 backdrop-blur-xs"
            onClick={closeAll}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Keyboard shortcuts"
            className="relative z-10 w-full max-w-md rounded-2xl border border-border-subtle bg-surface p-5 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-border-subtle pb-3">
              <div className="flex items-center gap-2">
                <Keyboard
                  className="h-4 w-4 text-emerald-deep"
                  aria-hidden="true"
                />
                <h2 className="font-display text-sm font-bold text-ink">
                  Keyboard Navigation Shortcuts
                </h2>
              </div>
              <button
                type="button"
                onClick={closeAll}
                aria-label="Close keyboard shortcuts"
                className="rounded-lg p-1 text-ink-muted hover:bg-surface-muted hover:text-ink cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between py-1">
                <span className="text-ink-muted">Quick navigation &amp; search</span>
                <kbd className="rounded-md border border-border-subtle bg-canvas px-2 py-0.5 font-mono text-[11px] text-ink">
                  Ctrl / Cmd + K
                </kbd>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-ink-muted">Focus search input</span>
                <kbd className="rounded-md border border-border-subtle bg-canvas px-2 py-0.5 font-mono text-[11px] text-ink">
                  /
                </kbd>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-ink-muted">Show keyboard shortcuts</span>
                <kbd className="rounded-md border border-border-subtle bg-canvas px-2 py-0.5 font-mono text-[11px] text-ink">
                  ?
                </kbd>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="text-ink-muted">Close menu or dialog</span>
                <kbd className="rounded-md border border-border-subtle bg-canvas px-2 py-0.5 font-mono text-[11px] text-ink">
                  Esc
                </kbd>
              </div>
            </div>

            <div className="border-t border-border-subtle pt-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-2">
                Go To Pages
              </p>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                {KEYBOARD_NAV_ITEMS.map((item) => (
                  <div
                    key={item.href}
                    className="flex items-center justify-between"
                  >
                    <span className="text-ink-muted truncate">{item.label}</span>
                    <kbd className="rounded border border-border-subtle bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-ink">
                      {item.chord}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
