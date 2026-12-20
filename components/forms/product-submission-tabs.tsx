"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Info, Rocket, Users } from "lucide-react";
import type { Category } from "@/types/domain";
import {
  submitCommunitySuggestionAction,
  submitFounderProductAction,
  type SubmissionActionState,
} from "@/app/dashboard/products/actions";
import { Button } from "@/components/ui/button";
import { Card, Input } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface ProductSubmissionTabsProps {
  categories: Category[];
}

const initialState: SubmissionActionState = {};
const PLATFORMS = ["web", "android", "ios", "desktop", "api", "other"] as const;

export function ProductSubmissionTabs({
  categories,
}: ProductSubmissionTabsProps) {
  const [tab, setTab] = React.useState<"founder" | "community">("founder");
  const [founderState, founderAction, founderPending] = React.useActionState(
    submitFounderProductAction,
    initialState
  );
  const [communityState, communityAction, communityPending] =
    React.useActionState(submitCommunitySuggestionAction, initialState);

  const activeState = tab === "founder" ? founderState : communityState;

  return (
    <div className="space-y-6">
      {/* Eligibility Banner (PRD Section 3) */}
      <div className="rounded-2xl border border-[#C7E6D0] bg-[#F2FBF4] p-4 text-xs text-emerald-deep flex items-start gap-3">
        <Info className="h-4 w-4 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-semibold">
            Standard product listings are currently free to submit — no payment
            required at launch.
          </p>
          <p className="text-emerald-deep/80">
            Products must be genuine digital software (SaaS, app, API, tool)
            with a Nigerian founder, builder team, or Nigerian origin. Physical
            goods and ordinary brochure sites are not eligible.{" "}
            <Link href="/guidelines" className="underline font-medium">
              Read full rules
            </Link>
            .
          </p>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-surface-muted p-1.5 border border-border-subtle">
        <button
          type="button"
          onClick={() => setTab("founder")}
          className={cn(
            "flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-xs font-semibold transition-colors cursor-pointer",
            tab === "founder"
              ? "bg-emerald-deep text-white shadow-xs"
              : "text-ink-muted hover:text-ink"
          )}
        >
          <Rocket className="h-3.5 w-3.5" aria-hidden="true" />
          Founder / Team Submission
        </button>
        <button
          type="button"
          onClick={() => setTab("community")}
          className={cn(
            "flex items-center justify-center gap-2 rounded-xl py-2.5 px-3 text-xs font-semibold transition-colors cursor-pointer",
            tab === "community"
              ? "bg-emerald-deep text-white shadow-xs"
              : "text-ink-muted hover:text-ink"
          )}
        >
          <Users className="h-3.5 w-3.5" />
          Suggest a Product
        </button>
      </div>

      {activeState.error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
        >
          {activeState.error}
        </div>
      )}

      {activeState.warning && (
        <div
          role="status"
          className="rounded-2xl border border-border-subtle bg-surface-muted px-4 py-3 text-xs text-ink"
        >
          {activeState.warning}
        </div>
      )}

      {activeState.success && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 flex items-center justify-between gap-3"
        >
          <span className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="h-4 w-4 text-emerald-700" />
            {activeState.success}
          </span>
          <Link
            href="/dashboard/products"
            className="shrink-0 font-semibold underline"
          >
            View status
          </Link>
        </div>
      )}

      {tab === "founder" ? (
        <Card className="p-6">
          <form action={founderAction} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">
                  Product name *
                </label>
                <Input name="name" required placeholder="e.g. Paystack" />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">
                  Product website URL *
                </label>
                <Input
                  name="websiteUrl"
                  type="url"
                  required
                  placeholder="https://yourproduct.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Short tagline *
              </label>
              <Input
                name="tagline"
                required
                maxLength={140}
                placeholder="One-line summary of what your product does"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Short description *
              </label>
              <textarea
                name="shortDescription"
                required
                rows={2}
                maxLength={300}
                placeholder="Brief overview shown in previews and search snippets..."
                className="w-full rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-emerald-deep"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Full description *
              </label>
              <textarea
                name="fullDescription"
                required
                rows={4}
                placeholder="Explain key features, who it is built for, and how it works..."
                className="w-full rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-emerald-deep"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">
                  Primary category *
                </label>
                <select
                  name="primaryCategoryId"
                  required
                  className="h-10 w-full rounded-xl border border-border-subtle bg-surface px-3 text-sm text-ink"
                >
                  <option value="">Select category</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">
                  Pricing model *
                </label>
                <select
                  name="pricingModel"
                  defaultValue="freemium"
                  className="h-10 w-full rounded-xl border border-border-subtle bg-surface px-3 text-sm text-ink"
                >
                  <option value="free">Free</option>
                  <option value="freemium">Freemium</option>
                  <option value="paid">Paid</option>
                  <option value="open_source">Open Source</option>
                  <option value="contact">Contact for Pricing</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">
                  Availability *
                </label>
                <select
                  name="availabilityStatus"
                  defaultValue="live"
                  className="h-10 w-full rounded-xl border border-border-subtle bg-surface px-3 text-sm text-ink"
                >
                  <option value="live">Live</option>
                  <option value="beta">Beta</option>
                  <option value="waitlist">Waitlist</option>
                  <option value="coming_soon">Coming Soon</option>
                </select>
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-ink mb-1.5">
                Supported platforms *
              </span>
              <div className="flex flex-wrap gap-2">
                {PLATFORMS.map((platform) => (
                  <label
                    key={platform}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border-subtle bg-canvas px-3 py-1.5 text-xs font-medium text-ink cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      name="platforms"
                      value={platform}
                      defaultChecked={platform === "web"}
                      className="accent-emerald-deep"
                    />
                    <span className="uppercase font-mono">{platform}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">
                  Nigerian connection type *
                </label>
                <select
                  name="nigerianConnectionType"
                  defaultValue="nigerian_founded"
                  className="h-10 w-full rounded-xl border border-border-subtle bg-surface px-3 text-sm text-ink"
                >
                  <option value="nigerian_founded">Nigerian-founded</option>
                  <option value="nigerian_built">Nigerian-built</option>
                  <option value="nigerian_origin">Nigerian-origin</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">
                  Company / Team name (optional)
                </label>
                <Input name="companyName" placeholder="e.g. Acme Labs Nigeria" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Nigerian connection explanation *
              </label>
              <textarea
                name="nigerianConnectionDescription"
                required
                rows={2}
                placeholder="Briefly describe the Nigerian founder(s) or engineering team behind this product."
                className="w-full rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-emerald-deep"
              />
            </div>

            <div className="space-y-2 pt-2 border-t border-border-subtle text-xs text-ink-muted">
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="confirmedPublishable"
                  required
                  className="mt-0.5 accent-emerald-deep"
                />
                <span>
                  I confirm that the submitted product information may be
                  published publicly on NaijaDirectory.
                </span>
              </label>
              <label className="flex items-start gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="declaredAuthorized"
                  required
                  className="mt-0.5 accent-emerald-deep"
                />
                <span>
                  I declare that I am a founder or authorised representative of
                  this product.
                </span>
              </label>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              disabled={founderPending}
            >
              {founderPending ? "Submitting..." : "Submit Product for Free Review"}
            </Button>
          </form>
        </Card>
      ) : (
        <Card className="p-6">
          <p className="text-xs text-ink-muted mb-4">
            Community suggestions create an unclaimed product listing for
            moderator review and do not grant ownership.
          </p>
          <form action={communityAction} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">
                  Product name *
                </label>
                <Input name="name" required placeholder="Product name" />
              </div>
              <div>
                <label className="block text-xs font-medium text-ink mb-1.5">
                  Product website URL *
                </label>
                <Input
                  name="websiteUrl"
                  type="url"
                  required
                  placeholder="https://example.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Suggested category *
              </label>
              <select
                name="primaryCategoryId"
                required
                className="h-10 w-full rounded-xl border border-border-subtle bg-surface px-3 text-sm text-ink"
              >
                <option value="">Select category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                What does this product do? *
              </label>
              <textarea
                name="shortDescription"
                required
                rows={2}
                placeholder="Short explanation of the digital product..."
                className="w-full rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-emerald-deep"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-ink mb-1.5">
                Nigerian connection *
              </label>
              <select
                name="nigerianConnectionType"
                defaultValue="nigerian_founded"
                className="h-10 w-full rounded-xl border border-border-subtle bg-surface px-3 text-sm text-ink mb-2"
              >
                <option value="nigerian_founded">Nigerian-founded</option>
                <option value="nigerian_built">Nigerian-built</option>
                <option value="nigerian_origin">Nigerian-origin</option>
              </select>
              <textarea
                name="nigerianConnectionDescription"
                required
                rows={2}
                placeholder="Why do you believe this product is Nigerian-built or Nigerian-founded?"
                className="w-full rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-emerald-deep"
              />
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              disabled={communityPending}
            >
              {communityPending ? "Submitting..." : "Submit Community Suggestion"}
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}
