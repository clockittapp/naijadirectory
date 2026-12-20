"use client";

import * as React from "react";
import Link from "next/link";
import {
  submitLaunchAction,
  type LaunchActionState,
} from "@/app/dashboard/launches/actions";
import { Button } from "@/components/ui/button";
import { Card, Input } from "@/components/ui/card";

interface LaunchSubmissionFormProps {
  products: { id: string; name: string }[];
}

const initialState: LaunchActionState = {};

export function LaunchSubmissionForm({ products }: LaunchSubmissionFormProps) {
  const [state, formAction, isPending] = React.useActionState(
    submitLaunchAction,
    initialState
  );

  return (
    <Card className="p-6">
      {state.error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
        >
          {state.error}
        </div>
      )}

      {state.success && (
        <div
          role="status"
          className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900 flex items-center justify-between"
        >
          <span>{state.success}</span>
          <Link href="/dashboard/launches" className="font-semibold underline">
            View launches
          </Link>
        </div>
      )}

      <form action={formAction} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-ink mb-1.5">
            Product *
          </label>
          <select
            name="productId"
            required
            className="h-10 w-full rounded-xl border border-border-subtle bg-surface px-3 text-sm text-ink"
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-ink mb-1.5">
            Launch title *
          </label>
          <Input
            name="title"
            required
            maxLength={120}
            placeholder="e.g. NairaFlow 2.0 — Automated Treasury for Nigerian SaaS"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-ink mb-1.5">
            Preferred launch date (optional)
          </label>
          <Input name="launchDate" type="date" />
        </div>

        <div>
          <label className="block text-xs font-medium text-ink mb-1.5">
            Launch story &amp; what&apos;s new *
          </label>
          <textarea
            name="description"
            required
            rows={4}
            placeholder="Tell the community why you built this, what changed, and what feedback you're looking for..."
            className="w-full rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-emerald-deep"
          />
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="w-full"
          disabled={isPending}
        >
          {isPending ? "Submitting launch..." : "Submit Launch for Review"}
        </Button>
      </form>
    </Card>
  );
}
