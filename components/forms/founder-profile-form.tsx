"use client";

import * as React from "react";
import Link from "next/link";
import type { Profile } from "@/types/domain";
import {
  updateFounderProfileAction,
  type ProfileActionState,
} from "@/app/dashboard/profile/actions";
import { Button } from "@/components/ui/button";
import { Card, Input } from "@/components/ui/card";

interface FounderProfileFormProps {
  profile: Profile | null;
}

const initialState: ProfileActionState = {};

export function FounderProfileForm({ profile }: FounderProfileFormProps) {
  const [state, formAction, isPending] = React.useActionState(
    updateFounderProfileAction,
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
          {profile?.username && (
            <Link
              href={`/founders/${profile.username}`}
              className="font-semibold underline"
            >
              View public profile
            </Link>
          )}
        </div>
      )}

      <form action={formAction} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-ink mb-1.5">
              Display name *
            </label>
            <Input
              name="displayName"
              required
              defaultValue={profile?.display_name ?? ""}
              placeholder="Adaeze Nwosu"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink mb-1.5">
              Username / slug *
            </label>
            <Input
              name="username"
              required
              defaultValue={profile?.username ?? ""}
              placeholder="adaeze_builds"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-ink mb-1.5">
            Short biography
          </label>
          <textarea
            name="bio"
            rows={3}
            maxLength={400}
            defaultValue={profile?.bio ?? ""}
            placeholder="Tell the community what you are building..."
            className="w-full rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-emerald-deep"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-ink mb-1.5">
              Location (optional)
            </label>
            <Input
              name="location"
              defaultValue={profile?.location ?? ""}
              placeholder="Lagos, Nigeria"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink mb-1.5">
              Website URL (optional)
            </label>
            <Input
              name="websiteUrl"
              type="url"
              defaultValue={profile?.website_url ?? ""}
              placeholder="https://adaeze.dev"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-ink mb-1.5">
              X / Twitter handle
            </label>
            <Input
              name="xHandle"
              defaultValue={profile?.social_links?.x ?? ""}
              placeholder="@adaeze"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink mb-1.5">
              GitHub handle
            </label>
            <Input
              name="githubHandle"
              defaultValue={profile?.social_links?.github ?? ""}
              placeholder="adaeze-dev"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-ink mb-1.5">
              LinkedIn URL
            </label>
            <Input
              name="linkedinUrl"
              type="url"
              defaultValue={profile?.social_links?.linkedin ?? ""}
              placeholder="https://linkedin.com/in/..."
            />
          </div>
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={isPending}
        >
          {isPending ? "Saving..." : "Save Profile"}
        </Button>
      </form>
    </Card>
  );
}
