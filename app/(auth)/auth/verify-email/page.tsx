import Link from "next/link";
import { MailCheck } from "lucide-react";
import { Card } from "@/components/ui/card";

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-center px-4 py-12">
      <div className="mx-auto w-full max-w-md">
        <Card className="p-6 sm:p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E6F4EA] text-emerald-deep">
            <MailCheck className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-ink">
            Check your inbox
          </h1>
          <p className="mt-2 text-sm text-ink-muted leading-relaxed">
            We sent a verification link to your email address. Click the link to
            confirm your account and access your NaijaDirectory dashboard.
          </p>
          <div className="mt-6">
            <Link
              href="/auth/sign-in"
              className="inline-flex items-center justify-center rounded-xl bg-emerald-deep px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-forest transition-colors"
            >
              Return to sign in
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}

