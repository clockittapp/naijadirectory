"use client";

export function KeyboardShortcutsTrigger() {
  return (
    <button
      type="button"
      onClick={() => {
        window.dispatchEvent(new CustomEvent("naijalaunches:open-shortcuts"));
      }}
      className="inline-flex items-center gap-1.5 text-[11px] text-ink-muted hover:text-emerald-deep transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-deep/40 rounded"
      aria-label="Open keyboard shortcuts help"
    >
      <span>Keyboard shortcuts</span>
      <kbd className="rounded border border-border-subtle bg-surface px-1.5 py-0.5 font-mono text-[10px] text-ink-secondary">
        ?
      </kbd>
    </button>
  );
}
