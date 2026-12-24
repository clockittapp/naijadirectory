import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { ShieldCheck, AlertCircle } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getCurrentSession } from "@/modules/authentication/service";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  approveOAuthConsentAction,
  denyOAuthConsentAction,
} from "@/app/oauth/consent/actions";

export const metadata: Metadata = {
  title: "Authorize Application | NaijaLaunches",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const SCOPE_DESCRIPTIONS: Record<string, string> = {
  openid: "Verify your NaijaLaunches account identity",
  profile: "Read your public profile details (name, username)",
  email: "Read your account email address",
};

function getSafeHost(url: string): string {
  try {
    return new URL(url).origin;
  } catch {
    return "External application";
  }
}

export default async function OAuthConsentPage({
  searchParams,
}: {
  searchParams: Promise<{ authorization_id?: string; error?: string }>;
}) {
  const params = await searchParams;
  const authorizationId = params.authorization_id?.trim() ?? "";
  const errorParam = params.error?.trim() ?? "";

  if (!authorizationId) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md items-center px-4 py-12">
        <Card className="w-full p-6 space-y-4">
          <div className="flex items-center gap-2 text-ink">
            <AlertCircle className="h-5 w-5 text-emerald-deep" />
            <h1 className="font-display text-lg font-bold">
              Invalid Authorization Request
            </h1>
          </div>
          <p className="text-sm text-ink-muted">
            This authorization link is missing a required authorization ID.
            Please restart the connection from your AI assistant.
          </p>
          <Link
            href="/"
            className="inline-flex text-sm font-semibold text-emerald-deep hover:underline"
          >
            Return to NaijaLaunches
          </Link>
        </Card>
      </main>
    );
  }

  const session = await getCurrentSession();
  if (!session) {
    const nextPath = `/oauth/consent?authorization_id=${encodeURIComponent(
      authorizationId
    )}`;
    redirect(`/auth/sign-in?next=${encodeURIComponent(nextPath)}`);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md items-center px-4 py-12">
        <Card className="w-full p-6 space-y-3">
          <h1 className="font-display text-lg font-bold text-ink">
            Authorization Unavailable
          </h1>
          <p className="text-sm text-ink-muted">
            Supabase authentication is not configured for this environment.
          </p>
        </Card>
      </main>
    );
  }

  const { data, error } =
    await supabase.auth.oauth.getAuthorizationDetails(authorizationId);

  if (error || !data) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md items-center px-4 py-12">
        <Card className="w-full p-6 space-y-4">
          <div className="flex items-center gap-2 text-ink">
            <AlertCircle className="h-5 w-5 text-emerald-deep" />
            <h1 className="font-display text-lg font-bold">
              Authorization Expired or Invalid
            </h1>
          </div>
          <p className="text-sm text-ink-muted">
            This OAuth request could not be loaded. It may have expired or
            already been completed.
          </p>
          <Link
            href="/dashboard"
            className="inline-flex text-sm font-semibold text-emerald-deep hover:underline"
          >
            Go to Dashboard
          </Link>
        </Card>
      </main>
    );
  }

  // If the user has already consented, Supabase returns a redirect URL directly.
  if (!("authorization_id" in data)) {
    redirect(data.redirect_url);
  }

  const requestedScopes = data.scope
    ? data.scope.trim().split(/\s+/).filter(Boolean)
    : ["openid"];

  const clientName = data.client.name || "External MCP Client";
  const redirectOrigin = getSafeHost(data.redirect_uri);

  return (
    <main className="mx-auto flex min-h-screen max-w-lg items-center px-4 py-12">
      <Card className="w-full p-6 sm:p-8 space-y-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-soft text-emerald-deep">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-ink">
              Authorize {clientName}
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              This application is requesting access to connect to
              NaijaLaunches on your behalf.
            </p>
          </div>
        </div>

        {errorParam && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
            Could not complete your authorization decision. Please try again.
          </div>
        )}

        <div className="rounded-xl border border-border-subtle bg-canvas p-4 space-y-2 text-xs">
          <div className="flex justify-between gap-2">
            <span className="text-ink-muted">Signed in as</span>
            <span className="font-medium text-ink">
              {session.profile?.display_name ?? session.email ?? session.userId}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-ink-muted">Redirects back to</span>
            <span className="font-mono text-ink break-all">{redirectOrigin}</span>
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
            Requested Permissions
          </h2>
          <ul className="space-y-2 text-sm text-ink">
            {requestedScopes.map((scope) => (
              <li
                key={scope}
                className="flex items-start gap-2 rounded-lg border border-border-subtle px-3 py-2"
              >
                <span className="mt-0.5 font-mono text-xs font-semibold text-emerald-deep">
                  {scope}
                </span>
                <span className="text-xs text-ink-muted">
                  {SCOPE_DESCRIPTIONS[scope] ?? "Access requested by this client"}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-xs text-ink-muted">
          You can revoke this client&apos;s access at any time from your account.
        </p>

        <div className="flex flex-col-reverse sm:flex-row gap-3">
          <form action={denyOAuthConsentAction} className="flex-1">
            <input
              type="hidden"
              name="authorization_id"
              value={data.authorization_id}
            />
            <Button type="submit" variant="secondary" className="w-full">
              Deny
            </Button>
          </form>
          <form action={approveOAuthConsentAction} className="flex-1">
            <input
              type="hidden"
              name="authorization_id"
              value={data.authorization_id}
            />
            <Button type="submit" variant="primary" className="w-full">
              Approve Access
            </Button>
          </form>
        </div>
      </Card>
    </main>
  );
}
