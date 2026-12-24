"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Lock, Mail } from "lucide-react";
import { GoogleOAuthButton } from "@/components/auth/google-oauth-button";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Button } from "@/components/ui/button";
import { Card, Input } from "@/components/ui/card";
import { sanitizeNextPath } from "@/lib/auth/redirects";
import { signInAction, type AuthActionResult } from "../actions";

const initialState: AuthActionResult = {};

function SignInFormContent() {
  const searchParams = useSearchParams();
  const nextPath = sanitizeNextPath(searchParams.get("next"), "");
  const [state, formAction, isPending] = React.useActionState(
    signInAction,
    initialState
  );

  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <Link href="/" className="inline-flex items-center mb-8">
          <BrandLogo tone="light" size="md" />
        </Link>

        <Card className="p-6 sm:p-8">
          <h1 className="font-display text-2xl font-bold text-ink">
            Welcome back
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Sign in to submit products, launch updates, and vote on Nigerian SaaS.
          </p>

          {state.error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
            >
              {state.error}
            </div>
          )}

          <div className="mt-6">
            <GoogleOAuthButton
              label="Continue with Google"
              nextPath={nextPath || "/"}
            />
          </div>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-border-subtle" />
            <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
              or with email
            </span>
            <div className="h-px flex-1 bg-border-subtle" />
          </div>

          <form action={formAction} className="space-y-4">
            {nextPath && <input type="hidden" name="next" value={nextPath} />}
            <div>
              <label
                htmlFor="email"
                className="block text-xs font-medium text-ink mb-1.5"
              >
                Email address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-ink-muted" />
                <Input
                  id="email"
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="founder@company.ng"
                  className="pl-10"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="password"
                  className="block text-xs font-medium text-ink"
                >
                  Password
                </label>
                <Link
                  href="/auth/forgot-password"
                  className="text-xs font-medium text-emerald-deep hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-ink-muted" />
                <Input
                  id="password"
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="pl-10"
                />
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full mt-2"
              disabled={isPending}
            >
              {isPending ? "Signing in..." : "Sign in"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-ink-muted">
            New to NaijaLaunches?{" "}
            <Link
              href="/auth/sign-up"
              className="font-semibold text-emerald-deep hover:underline"
            >
              Create an account
            </Link>
          </p>
        </Card>
      </div>
    </div>
  );
}

export default function SignInPage() {
  return (
    <React.Suspense fallback={<div className="min-h-screen bg-canvas" />}>
      <SignInFormContent />
    </React.Suspense>
  );
}
