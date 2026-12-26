import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/seo";
import { getPublishedProductBySlug } from "@/modules/products/queries";
import { PRICING_MODEL_LABELS } from "@/modules/products/types";

export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function ProductOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { product } = await getPublishedProductBySlug(slug);

  if (!product) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: "64px",
            background: "linear-gradient(135deg, #0d110e 0%, #0f291e 55%, #065f46 100%)",
            color: "#ffffff",
            fontFamily: "sans-serif",
          }}
        >
          <div style={{ fontSize: "28px", color: "#6ee7b7", fontWeight: 700 }}>
            {SITE_NAME}
          </div>
          <div style={{ fontSize: "48px", fontWeight: 800, marginTop: "16px" }}>
            Nigerian Digital Product Directory
          </div>
        </div>
      ),
      { ...size }
    );
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background:
            "linear-gradient(135deg, #0d110e 0%, #0f291e 55%, #065f46 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              fontSize: "24px",
              fontWeight: 700,
              color: "#6ee7b7",
            }}
          >
            <div
              style={{
                width: "16px",
                height: "16px",
                borderRadius: "9999px",
                background: "#10b981",
              }}
            />
            {SITE_NAME}
          </div>
          <div
            style={{
              fontSize: "20px",
              fontWeight: 600,
              color: "#a7f3d0",
              border: "1px solid rgba(167, 243, 208, 0.35)",
              borderRadius: "9999px",
              padding: "8px 20px",
            }}
          >
            {product.category_name}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "62px",
              fontWeight: 800,
              lineHeight: 1.1,
              maxWidth: "1020px",
            }}
          >
            {product.name}
          </div>
          <div
            style={{
              fontSize: "28px",
              color: "#d1fae5",
              maxWidth: "940px",
              lineHeight: 1.35,
            }}
          >
            {product.tagline}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: "20px",
            color: "#a7f3d0",
          }}
        >
          <span>{PRICING_MODEL_LABELS[product.pricing_model]}</span>
          <span>
            {product.verification_status === "verified"
              ? "Verified Nigerian Product"
              : "Nigerian Digital Product"}
          </span>
        </div>
      </div>
    ),
    { ...size }
  );
}
