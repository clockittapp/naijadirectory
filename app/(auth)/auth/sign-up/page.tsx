"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, Lock, Mail, User } from "lucide-react";
import { GoogleOAuthButton } from "@/components/auth/google-oauth-button";
import { Button } from "@/components/ui/button";
import { Card, Input } from "@/components/ui/card";
import { signUpAction, type AuthActionResult } from "../actions";

const initialState: AuthActionResult = {};

export default function SignUpPage() {
  const [state, formAction, isPending] = React.useActionState(
    signUpAction,
    initialState
  );

  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <Link href="/" className="inline-flex items-center gap-2.5 mb-8">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-deep text-citron font-display font-bold text-base">
            N
          </span>
          <span className="font-display text-lg font-bold text-ink">
            NaijaDirectory
          </span>
        </Link>

        <Card className="p-6 sm:p-8">
          <h1 className="font-display text-2xl font-bold text-ink">
            Create your account
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Continue with Google or sign up with email to submit Nigerian-built
            digital products and support local founders.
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
            <GoogleOAuthButton label="Continue with Google" />
          </div>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-border-subtle" />
            <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
              or sign up with email
            </span>
            <div className="h-px flex-1 bg-border-subtle" />
          </div>

          <form action={formAction} className="space-y-4">
            <div>
              <label
                htmlFor="displayName"
                className="block text-xs font-medium text-ink mb-1.5"
              >
                Full name or builder alias
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-3 h-4 w-4 text-ink-muted" />
                <Input
                  id="displayName"
                  name="displayName"
                  type="text"
                  required
                  placeholder="Chinedu Okafor"
                  className="pl-10"
                />
              </div>
            </div>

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
              <label
                htmlFor="password"
                className="block text-xs font-medium text-ink mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-ink-muted" />
                <Input
                  id="password"
                  name="password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
                  className="pl-10"
                />
              </div>
            </div>

            <Button
              type="submit"
              variant="citron"
              size="lg"
              className="w-full mt-2"
              disabled={isPending}
            >
              {isPending ? "Creating account..." : "Create account"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </form>

          <div className="mt-6 space-y-2 text-center text-xs text-ink-muted">
            <p>
              Already have an account?{" "}
              <Link
                href="/auth/sign-in"
                className="font-semibold text-emerald-deep hover:underline"
              >
                Sign in
              </Link>
            </p>
            <p>
              <Link
                href="/auth/forgot-password"
                className="font-medium text-emerald-deep hover:underline"
              >
                Forgot password?
              </Link>
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}

