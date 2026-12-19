import { describe, expect, it } from "vitest";
import {
  communitySuggestionSchema,
  founderSubmissionSchema,
  ownershipClaimSchema,
} from "@/lib/validation/submissions";
import {
  isModerationDecisionRequiringNotes,
  isValidSubmissionTransition,
} from "@/modules/submissions/lifecycle";

describe("Submission Validation Schemas", () => {
  it("validates a complete founder submission and requires authorization checkboxes", () => {
    const valid = founderSubmissionSchema.safeParse({
      name: "NairaFlow",
      tagline: "Automated treasury and invoicing for Nigerian startups.",
      websiteUrl: "https://nairaflow.ng",
      shortDescription: "Manage Naira and USD invoicing, payouts, and receipts.",
      fullDescription:
        "NairaFlow is a Nigerian-built financial operations platform designed for SaaS teams and agencies.",
      primaryCategoryId: "cat-fintech",
      pricingModel: "freemium",
      platforms: ["web", "api"],
      availabilityStatus: "live",
      nigerianConnectionType: "nigerian_founded",
      nigerianConnectionDescription: "Founded and engineered in Lagos, Nigeria.",
      confirmedPublishable: true,
      declaredAuthorized: true,
    });

    expect(valid.success).toBe(true);

    const missingAuth = founderSubmissionSchema.safeParse({
      name: "NairaFlow",
      tagline: "Automated treasury and invoicing for Nigerian startups.",
      websiteUrl: "https://nairaflow.ng",
      shortDescription: "Manage Naira and USD invoicing, payouts, and receipts.",
      fullDescription:
        "NairaFlow is a Nigerian-built financial operations platform designed for SaaS teams and agencies.",
      primaryCategoryId: "cat-fintech",
      pricingModel: "freemium",
      platforms: ["web"],
      availabilityStatus: "live",
      nigerianConnectionType: "nigerian_founded",
      nigerianConnectionDescription: "Founded and engineered in Lagos, Nigeria.",
      confirmedPublishable: true,
      declaredAuthorized: false,
    });

    expect(missingAuth.success).toBe(false);
  });

  it("validates lighter community suggestions", () => {
    const result = communitySuggestionSchema.safeParse({
      name: "Kuda Business",
      websiteUrl: "https://kuda.com",
      shortDescription: "Digital business banking app built for Nigerian SMEs.",
      primaryCategoryId: "cat-fintech",
      nigerianConnectionType: "nigerian_founded",
      nigerianConnectionDescription: "Founded by Nigerian entrepreneurs.",
    });

    expect(result.success).toBe(true);
  });

  it("validates ownership claim payloads", () => {
    expect(
      ownershipClaimSchema.safeParse({
        productId: "550e8400-e29b-41d4-a716-446655440000",
        verificationType: "official_domain_email",
        evidenceReference: "founder@nairaflow.ng",
      }).success
    ).toBe(true);
  });
});

describe("Submission Lifecycle State Machine", () => {
  it("allows valid state transitions and blocks invalid shortcuts", () => {
    expect(isValidSubmissionTransition("draft", "pending")).toBe(true);
    expect(isValidSubmissionTransition("pending", "under_review")).toBe(true);
    expect(isValidSubmissionTransition("pending", "published")).toBe(true);
    expect(isValidSubmissionTransition("changes_requested", "pending")).toBe(true);

    expect(isValidSubmissionTransition("draft", "published")).toBe(false);
    expect(isValidSubmissionTransition("rejected", "published")).toBe(false);
  });

  it("requires moderator notes for changes_requested, rejected, and suspended", () => {
    expect(isModerationDecisionRequiringNotes("changes_requested")).toBe(true);
    expect(isModerationDecisionRequiringNotes("rejected")).toBe(true);
    expect(isModerationDecisionRequiringNotes("suspended")).toBe(true);
    expect(isModerationDecisionRequiringNotes("published")).toBe(false);
  });
});
