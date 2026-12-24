import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getPublicSupabaseEnv } from "@/lib/env";

const SUPABASE_FETCH_TIMEOUT_MS = 8000;

function fetchWithTimeout(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const timeoutSignal = AbortSignal.timeout(SUPABASE_FETCH_TIMEOUT_MS);
  const signal = init?.signal
    ? AbortSignal.any([init.signal, timeoutSignal])
    : timeoutSignal;

  return fetch(input, { ...init, signal });
}

/**
 * Stateless, server-only public Supabase client using the anon key only.
 * Intended for unauthenticated read-only queries (RLS enforces published-only access).
 */
export function createSupabasePublicClient(): SupabaseClient | null {
  if (typeof window !== "undefined") {
    throw new Error("createSupabasePublicClient must only be called on the server.");
  }

  const env = getPublicSupabaseEnv();
  if (!env) {
    return null;
  }

  return createClient(env.url, env.anonKey, {
    global: {
      fetch: fetchWithTimeout,
    },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

/**
 * Stateless, request-scoped Supabase client authenticated via an OAuth/JWT Bearer token.
 * Uses the anon key + Authorization header so PostgreSQL RLS policies remain enforced.
 * Never uses the service role key.
 */
export function createSupabaseBearerClient(
  accessToken: string
): SupabaseClient | null {
  if (typeof window !== "undefined") {
    throw new Error("createSupabaseBearerClient must only be called on the server.");
  }

  const token = accessToken.trim();
  if (!token) {
    throw new Error("A non-empty Bearer access token is required.");
  }

  const env = getPublicSupabaseEnv();
  if (!env) {
    return null;
  }

  return createClient(env.url, env.anonKey, {
    global: {
      fetch: fetchWithTimeout,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
