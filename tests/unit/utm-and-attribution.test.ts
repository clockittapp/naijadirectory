import { describe, expect, it } from "vitest";
import {
  buildCampaignUrl,
  buildTrackedOutboundUrl,
  classifyTrafficSource,
  getDeviceCategory,
  isAllowedHttpUrl,
  isBotUserAgent,
} from "@/lib/analytics/utm";

describe("UTM tracking & outbound URL builder", () => {
  it("appends default NaijaLaunches UTM params to a clean URL", () => {
    const out = buildTrackedOutboundUrl("https://example.com");
    expect(out).toBe(
      "https://example.com/?utm_source=naijalaunches&utm_medium=referral&utm_campaign=product_listing"
    );
  });

  it("uses product-specific campaign identifier when slug is provided", () => {
    const out = buildTrackedOutboundUrl("https://lodgehere.com.ng", {
      productSlug: "lodgehere",
    });
    expect(out).toBe(
      "https://lodgehere.com.ng/?utm_source=naijalaunches&utm_medium=referral&utm_campaign=lodgehere_listing"
    );
  });

  it("preserves existing query parameters and hash fragments", () => {
    const out = buildTrackedOutboundUrl(
      "https://example.com/pricing?plan=pro&ref=home#faq",
      { productSlug: "clockitt" }
    );
    expect(out).not.toBeNull();
    const parsed = new URL(out!);
    expect(parsed.searchParams.get("plan")).toBe("pro");
    expect(parsed.searchParams.get("ref")).toBe("home");
    expect(parsed.searchParams.get("utm_source")).toBe("naijalaunches");
    expect(parsed.searchParams.get("utm_medium")).toBe("referral");
    expect(parsed.searchParams.get("utm_campaign")).toBe("clockitt_listing");
    expect(parsed.hash).toBe("#faq");
  });

  it("does not overwrite existing third-party UTM parameters", () => {
    const original =
      "https://example.com/?utm_source=google&utm_medium=cpc&utm_campaign=spring_sale";
    const out = buildTrackedOutboundUrl(original, { productSlug: "paxgadgets" });
    expect(out).not.toBeNull();
    const parsed = new URL(out!);
    expect(parsed.searchParams.get("utm_source")).toBe("google");
    expect(parsed.searchParams.get("utm_medium")).toBe("cpc");
    expect(parsed.searchParams.get("utm_campaign")).toBe("spring_sale");
  });

  it("rejects non-HTTP(S) redirect destinations", () => {
    expect(isAllowedHttpUrl("javascript:alert(1)")).toBeNull();
    expect(isAllowedHttpUrl("data:text/html,<h1>x</h1>")).toBeNull();
    expect(buildTrackedOutboundUrl("javascript:alert(1)")).toBeNull();
    expect(buildTrackedOutboundUrl("ftp://example.com")).toBeNull();
  });
});

describe("traffic source attribution", () => {
  it("prioritizes explicit UTM campaign parameters", () => {
    expect(
      classifyTrafficSource({
        utmSource: "facebook",
        utmMedium: "social",
        utmCampaign: "product_launch",
      })
    ).toMatchObject({
      category: "social",
      source: "facebook",
      medium: "social",
      campaign: "product_launch",
    });

    expect(
      classifyTrafficSource({
        utmSource: "naijalaunches",
        utmMedium: "email",
        utmCampaign: "weekly_newsletter",
      })
    ).toMatchObject({
      category: "newsletter",
      source: "naijalaunches",
      medium: "email",
      campaign: "weekly_newsletter",
    });

    expect(
      classifyTrafficSource({
        utmSource: "google",
        utmMedium: "cpc",
        utmCampaign: "search_ads",
      })
    ).toMatchObject({
      category: "paid",
      source: "google",
      medium: "cpc",
      campaign: "search_ads",
    });
  });

  it("classifies search and social HTTP referrers when UTMs are absent", () => {
    expect(
      classifyTrafficSource({ referrer: "https://www.google.com/search?q=lagos" })
    ).toMatchObject({ category: "organic_search", source: "google" });
    expect(
      classifyTrafficSource({ referrer: "https://www.bing.com/search?q=api" })
    ).toMatchObject({ category: "organic_search", source: "bing" });
    expect(
      classifyTrafficSource({ referrer: "https://l.facebook.com/" })
    ).toMatchObject({ category: "social", source: "facebook" });
    expect(
      classifyTrafficSource({ referrer: "https://t.co/abc123" })
    ).toMatchObject({ category: "social", source: "x" });
    expect(
      classifyTrafficSource({ referrer: "https://www.linkedin.com/feed/" })
    ).toMatchObject({ category: "social", source: "linkedin" });
    expect(
      classifyTrafficSource({ referrer: "https://www.instagram.com/" })
    ).toMatchObject({ category: "social", source: "instagram" });
    expect(
      classifyTrafficSource({ referrer: "https://www.reddit.com/r/nigeria/" })
    ).toMatchObject({ category: "social", source: "reddit" });
    expect(
      classifyTrafficSource({ referrer: "https://wa.me/2348000000000" })
    ).toMatchObject({ category: "social", source: "whatsapp" });
  });

  it("classifies unknown referrers as referral and missing referrers as direct", () => {
    expect(
      classifyTrafficSource({ referrer: "https://techcabal.com/story" })
    ).toMatchObject({ category: "referral", source: "techcabal.com" });
    expect(classifyTrafficSource({})).toMatchObject({
      category: "direct",
      source: "direct",
      medium: "none",
    });
  });

  it("ignores self-referrals from the same host", () => {
    expect(
      classifyTrafficSource({
        referrer: "https://naijalaunches.vercel.app/explore",
        currentHost: "naijalaunches.vercel.app",
      })
    ).toMatchObject({ category: "direct", source: "direct" });
  });
});

describe("bot detection, device category, and campaign URL generator", () => {
  it("detects common bots and crawlers", () => {
    expect(
      isBotUserAgent("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)")
    ).toBe(true);
    expect(isBotUserAgent("curl/8.4.0")).toBe(true);
    expect(isBotUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)")).toBe(false);
  });

  it("categorizes devices coarsely without storing raw user-agent", () => {
    expect(getDeviceCategory("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)")).toBe("mobile");
    expect(getDeviceCategory("Mozilla/5.0 (iPad; CPU OS 17_0)")).toBe("tablet");
    expect(getDeviceCategory("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")).toBe("desktop");
  });

  it("generates social and newsletter campaign URLs on naijalaunches.vercel.app", () => {
    expect(
      buildCampaignUrl({
        productSlug: "lodgehere",
        preset: "facebook",
        baseUrl: "https://naijalaunches.vercel.app",
      })
    ).toBe(
      "https://naijalaunches.vercel.app/products/lodgehere?utm_source=facebook&utm_medium=social&utm_campaign=product_launch"
    );

    expect(
      buildCampaignUrl({
        productSlug: "lodgehere",
        preset: "newsletter",
        baseUrl: "https://naijalaunches.vercel.app",
      })
    ).toBe(
      "https://naijalaunches.vercel.app/products/lodgehere?utm_source=naijalaunches&utm_medium=email&utm_campaign=weekly_newsletter"
    );
  });
});
