"use client";

import * as React from "react";
import Link from "next/link";
import { Camera, Trash2 } from "lucide-react";
import type { Profile } from "@/types/domain";
import {
  updateFounderProfileAction,
  type ProfileActionState,
} from "@/app/dashboard/profile/actions";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, Input } from "@/components/ui/card";

interface FounderProfileFormProps {
  profile: Profile | null;
}

const initialState: ProfileActionState = {};
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

export function FounderProfileForm({ profile }: FounderProfileFormProps) {
  const [state, formAction, isPending] = React.useActionState(
    updateFounderProfileAction,
    initialState
  );

  const [avatarUrl, setAvatarUrl] = React.useState<string | null>(
    profile?.avatar_url ?? null
  );
  const [uploadingAvatar, setUploadingAvatar] = React.useState(false);
  const [avatarError, setAvatarError] = React.useState<string | null>(null);
  const [avatarSuccess, setAvatarSuccess] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const displayName = profile?.display_name ?? "Builder";

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setAvatarError(null);
    setAvatarSuccess(null);

    if (!file.type.startsWith("image/")) {
      setAvatarError("Please select a JPG, PNG, WebP, or GIF image.");
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      setAvatarError("Profile picture must be 2 MB or smaller.");
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    const previousUrl = avatarUrl;
    setAvatarUrl(previewUrl);
    setUploadingAvatar(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/profile/avatar", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        avatarUrl?: string;
        error?: string;
      };

      if (!response.ok || !payload.ok || !payload.avatarUrl) {
        setAvatarUrl(previousUrl);
        setAvatarError(payload.error ?? "Could not upload profile picture.");
        return;
      }

      setAvatarUrl(payload.avatarUrl);
      setAvatarSuccess("Profile picture updated.");
    } catch {
      setAvatarUrl(previousUrl);
      setAvatarError("Network error while uploading profile picture.");
    } finally {
      setUploadingAvatar(false);
      URL.revokeObjectURL(previewUrl);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  async function handleRemoveAvatar() {
    setAvatarError(null);
    setAvatarSuccess(null);
    setUploadingAvatar(true);

    try {
      const response = await fetch("/api/profile/avatar", {
        method: "DELETE",
      });
      const payload = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !payload.ok) {
        setAvatarError(payload.error ?? "Could not remove profile picture.");
        return;
      }
      setAvatarUrl(null);
      setAvatarSuccess("Profile picture removed.");
    } catch {
      setAvatarError("Network error while removing profile picture.");
    } finally {
      setUploadingAvatar(false);
    }
  }

  return (
    <Card className="p-6">
      {/* Profile Picture Upload */}
      <div className="mb-6 pb-6 border-b border-border-subtle flex flex-col sm:flex-row sm:items-center gap-4">
        <Avatar src={avatarUrl} name={displayName} size="lg" />

        <div className="flex-1">
          <h2 className="font-display text-sm font-semibold text-ink">
            Profile picture
          </h2>
          <p className="text-xs text-ink-muted mt-0.5">
            JPG, PNG, WebP, or GIF. Max 2 MB.
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={handleFileChange}
              aria-label="Upload profile picture"
              className="hidden"
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={uploadingAvatar}
              onClick={() => fileInputRef.current?.click()}
              className="rounded-full gap-1.5"
            >
              <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              {uploadingAvatar ? "Uploading..." : "Upload picture"}
            </Button>

            {avatarUrl && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={uploadingAvatar}
                onClick={handleRemoveAvatar}
                className="rounded-full gap-1.5 text-ink-muted hover:text-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Remove
              </Button>
            )}
          </div>

          {avatarError && (
            <p role="alert" className="mt-2 text-xs text-red-700">
              {avatarError}
            </p>
          )}
          {avatarSuccess && (
            <p role="status" className="mt-2 text-xs text-emerald-800">
              {avatarSuccess}
            </p>
          )}
        </div>
      </div>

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
          className="rounded-full"
        >
          {isPending ? "Saving..." : "Save Profile"}
        </Button>
      </form>
    </Card>
  );
}
