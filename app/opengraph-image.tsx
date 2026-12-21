import { ImageResponse } from "next/og";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/seo";

export const alt = `${SITE_NAME} — ${SITE_TAGLINE}`;
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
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
            gap: "14px",
            fontSize: "24px",
            fontWeight: 700,
            color: "#6ee7b7",
          }}
        >
          <div
            style={{
              width: "18px",
              height: "18px",
              borderRadius: "9999px",
              background: "#10b981",
            }}
          />
          {SITE_NAME}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: "58px",
              fontWeight: 800,
              lineHeight: 1.12,
              maxWidth: "960px",
            }}
          >
            {SITE_TAGLINE}
          </div>
          <div
            style={{
              fontSize: "26px",
              color: "#d1fae5",
              maxWidth: "880px",
              lineHeight: 1.4,
            }}
          >
            Discover Nigerian-built SaaS platforms, mobile apps, APIs, fintech,
            and AI tools.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: "20px",
            color: "#a7f3d0",
          }}
        >
          <span>Free Community Directory</span>
          <span>Made by Nigerian Builders</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
