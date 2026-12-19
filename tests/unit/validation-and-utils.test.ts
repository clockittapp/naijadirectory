import { describe, expect, it } from "vitest";
import { canonicalizeProductUrl, slugify } from "@/lib/utils";
import {
  forgotPasswordSchema,
  signInSchema,
  signUpSchema,
} from "@/lib/validation/auth";

describe("URL canonicalization & slug helpers", () => {
  it("creates clean URL slugs", () => {
    expect(slugify("Naija SaaS Hub!")).toBe("naija-saas-hub");
    expect(slugify("  Mono   Connect  ")).toBe("mono-connect");
  });

  it("canonicalizes product URLs and rejects invalid protocols", () => {
    expect(canonicalizeProductUrl("https://www.paystack.com/")).toEqual({
      normalizedUrl: "https://paystack.com",
      canonicalDomain: "paystack.com",
    });

    expect(canonicalizeProductUrl("javascript:alert(1)")).toBeNull();
    expect(canonicalizeProductUrl("not-a-url")).toBeNull();
  });
});

describe("Auth validation schemas", () => {
  it("validates sign-in input", () => {
    expect(
      signInSchema.safeParse({
        email: "founder@example.ng",
        password: "strongpassword123",
      }).success
    ).toBe(true);

    expect(
      signInSchema.safeParse({
        email: "bad-email",
        password: "short",
      }).success
    ).toBe(false);
  });

  it("validates sign-up input", () => {
    expect(
      signUpSchema.safeParse({
        displayName: "Tunde Bakare",
        email: "tunde@startup.ng",
        password: "password123",
      }).success
    ).toBe(true);
  });

  it("validates forgot-password input", () => {
    expect(
      forgotPasswordSchema.safeParse({ email: "user@domain.com" }).success
    ).toBe(true);
    expect(forgotPasswordSchema.safeParse({ email: "invalid" }).success).toBe(
      false
    );
  });
});

