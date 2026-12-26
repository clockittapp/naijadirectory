"use client";

import { ArrowUpRight } from "lucide-react";
import { trackGaEvent } from "@/components/analytics/google-analytics";

interface OutboundVisitButtonProps {
  productId: string;
  productSlug?: string;
  websiteUrl: string;
  productName: string;
}

export function OutboundVisitButton({
  productId,
  productSlug,
  websiteUrl,
  productName,
}: OutboundVisitButtonProps) {
  const href = productSlug
    ? `/go/${encodeURIComponent(productSlug)}`
    : websiteUrl;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Visit ${productName} website`}
      onClick={() => {
        trackGaEvent("outbound_click", {
          product_id: productId,
          product_slug: productSlug ?? undefined,
          product_name: productName,
        });
      }}
      className="inline-flex items-center justify-center gap-2 rounded-full bg-obsidian px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-deep transition-colors shadow-xs"
    >
      Visit Website
      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
    </a>
  );
}
