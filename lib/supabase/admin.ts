import { createClient } from "@supabase/supabase-js";
import { getPublicSupabaseEnv, getServiceRoleKey } from "@/lib/env";

const SUPABASE_ADMIN_FETCH_TIMEOUT_MS = 8000;

function fetchWithTimeout(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const timeoutSignal = AbortSignal.timeout(SUPABASE_ADMIN_FETCH_TIMEOUT_MS);
  const signal = init?.signal
    ? AbortSignal.any([init.signal, timeoutSignal])
    : timeoutSignal;

  return fetch(input, { ...init, signal });
}

/**
 * Server-only Supabase admin client using the service role key.
 * NEVER import this file in client components or expose it to the browser.
 */
export function createSupabaseAdminClient() {
  if (typeof window !== "undefined") {
    throw new Error("createSupabaseAdminClient cannot be called in the browser.");
  }
  const env = getPublicSupabaseEnv();
  if (!env) {
    throw new Error("Public Supabase environment variables are not configured.");
  }
  const serviceRoleKey = getServiceRoleKey();
  return createClient(env.url, serviceRoleKey, {
    global: {
      fetch: fetchWithTimeout,
    },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
