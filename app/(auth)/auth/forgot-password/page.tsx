"use client";

import * as React from "react";
import Link from "next/link";
import { Mail, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, Input } from "@/components/ui/card";
import { forgotPasswordAction, type AuthActionResult } from "../actions";

const initialState: AuthActionResult = {};

export default function ForgotPasswordPage() {
  const [state, formAction, isPending] = React.useActionState(
    forgotPasswordAction,
    initialState
  );

  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <Card className="p-6 sm:p-8">
          <h1 className="font-display text-2xl font-bold text-ink">
            Reset your password
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Enter the email tied to your NaijaDirectory account and we will send
            a reset link.
          </p>

          {state.error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
            >
              {state.error}
            </div>
          )}

          {state.success && (
            <div
              role="status"
              className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800"
            >
              {state.success}
            </div>
          )}

          <form action={formAction} className="mt-6 space-y-4">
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
                  placeholder="founder@company.ng"
                  className="pl-10"
                />
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full"
              disabled={isPending}
            >
              {isPending ? "Sending..." : "Send reset link"}
            </Button>
          </form>

          <Link
            href="/auth/sign-in"
            className="mt-6 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-deep hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to sign in
          </Link>
        </Card>
      </div>
    </div>
  );
}

