"use client";

import { useEffect, useRef } from "react";
import {
  captureAndGetAttribution,
  getOrCreateVisitorId,
  sendProductEvent,
  shouldRecordUniqueView,
} from "@/lib/analytics/client-attribution";

interface ProductTrackingProps {
  productId: string;
  productSlug: string;
}

export function ProductTracking({
  productId,
  productSlug,
}: ProductTrackingProps) {
  const firedRef = useRef(false);

  useEffect(() => {
    if (firedRef.current) return;
    firedRef.current = true;

    // Ensure first-party visitor ID and attribution cookies exist before any /go click
    getOrCreateVisitorId();
    captureAndGetAttribution();

    sendProductEvent({
      productId,
      productSlug,
      eventType: "product_view",
    });

    if (shouldRecordUniqueView(productId)) {
      sendProductEvent({
        productId,
        productSlug,
        eventType: "product_unique_view",
      });
    }
  }, [productId, productSlug]);

  return null;
}
