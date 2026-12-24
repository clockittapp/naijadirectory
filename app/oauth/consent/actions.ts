"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const AUTHORIZATION_ID_PATTERN = /^[a-zA-Z0-9_-]{8,128}$/;

function validateAuthorizationId(raw: FormDataEntryValue | null): string | null {
  const value = typeof raw === "string" ? raw.trim() : "";
  if (!AUTHORIZATION_ID_PATTERN.test(value)) {
    return null;
  }
  return value;
}

export async function approveOAuthConsentAction(formData: FormData) {
  const authorizationId = validateAuthorizationId(
    formData.get("authorization_id")
  );
  if (!authorizationId) {
    redirect("/oauth/consent?error=invalid_request");
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    redirect("/oauth/consent?error=unavailable");
  }

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    redirect(
      `/auth/sign-in?next=${encodeURIComponent(
        `/oauth/consent?authorization_id=${authorizationId}`
      )}`
    );
  }

  const { data, error } = await supabase.auth.oauth.approveAuthorization(
    authorizationId,
    { skipBrowserRedirect: true }
  );

  if (error || !data?.redirect_url) {
    redirect(
      `/oauth/consent?authorization_id=${encodeURIComponent(
        authorizationId
      )}&error=consent_failed`
    );
  }

  redirect(data.redirect_url);
}

export async function denyOAuthConsentAction(formData: FormData) {
  const authorizationId = validateAuthorizationId(
    formData.get("authorization_id")
  );
  if (!authorizationId) {
    redirect("/oauth/consent?error=invalid_request");
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    redirect("/oauth/consent?error=unavailable");
  }

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    redirect(
      `/auth/sign-in?next=${encodeURIComponent(
        `/oauth/consent?authorization_id=${authorizationId}`
      )}`
    );
  }

  const { data, error } = await supabase.auth.oauth.denyAuthorization(
    authorizationId,
    { skipBrowserRedirect: true }
  );

  if (error || !data?.redirect_url) {
    redirect(
      `/oauth/consent?authorization_id=${encodeURIComponent(
        authorizationId
      )}&error=consent_failed`
    );
  }

  redirect(data.redirect_url);
}
