const SAFE_INTERNAL_BASE = "https://naijalaunches.internal";
const MAX_DECODE_PASSES = 3;
const CONTROL_CHAR_PATTERN = /[\u0000-\u001f\u007f]/;
const TRAVERSAL_SEGMENT_PATTERN = /(^|\/)\.\.(\/|$)/;

/**
 * Decodes a string up to MAX_DECODE_PASSES times while rejecting malformed
 * percent encoding (`URIError`). Fails closed by returning null.
 */
function safeBoundedDecode(input: string): string[] | null {
  const variants: string[] = [input];
  let current = input;

  for (let i = 0; i < MAX_DECODE_PASSES; i++) {
    let decoded: string;
    try {
      decoded = decodeURIComponent(current);
    } catch {
      return null;
    }
    if (decoded === current) {
      break;
    }
    variants.push(decoded);
    current = decoded;
  }

  return variants;
}

function hasUnsafePathSequence(candidate: string): boolean {
  return (
    candidate.startsWith("//") ||
    candidate.includes("\\") ||
    CONTROL_CHAR_PATTERN.test(candidate) ||
    TRAVERSAL_SEGMENT_PATTERN.test(candidate)
  );
}

/**
 * Sanitizes an untrusted post-login `next` redirect parameter.
 * Permits only safe internal relative paths starting with a single `/`.
 * Rejects external URLs, protocol-relative URLs (raw, encoded, or mixed-case),
 * backslashes, double-encoded bypasses, malformed percent encoding, traversal
 * segments, and control characters. Fails closed to `fallback`.
 */
export function sanitizeNextPath(raw: unknown, fallback = "/"): string {
  if (typeof raw !== "string") {
    return fallback;
  }

  const value = raw.trim();
  if (!value || !value.startsWith("/")) {
    return fallback;
  }

  if (
    value.startsWith("//") ||
    value.includes("\\") ||
    CONTROL_CHAR_PATTERN.test(value)
  ) {
    return fallback;
  }

  // Extract raw pathname (before ? or #) so encoded traversal like /%2e%2e/
  // is rejected before URL normalization collapses it.
  const rawPathEnd = value.search(/[?#]/);
  const rawPathname = rawPathEnd === -1 ? value : value.slice(0, rawPathEnd);
  const rawPathVariants = safeBoundedDecode(rawPathname);
  if (!rawPathVariants) {
    return fallback;
  }
  for (const variant of rawPathVariants) {
    if (!variant.startsWith("/") || hasUnsafePathSequence(variant)) {
      return fallback;
    }
  }

  let parsed: URL;
  try {
    parsed = new URL(value, SAFE_INTERNAL_BASE);
  } catch {
    return fallback;
  }

  if (parsed.origin !== SAFE_INTERNAL_BASE) {
    return fallback;
  }

  // Re-validate bounded-decoded normalized pathname as defense-in-depth.
  const pathnameVariants = safeBoundedDecode(parsed.pathname);
  if (!pathnameVariants) {
    return fallback;
  }
  for (const variant of pathnameVariants) {
    if (!variant.startsWith("/") || hasUnsafePathSequence(variant)) {
      return fallback;
    }
  }

  // Also reject control chars or malformed percent encoding in raw search/hash.
  if (parsed.search) {
    const searchVariants = safeBoundedDecode(parsed.search);
    if (
      !searchVariants ||
      searchVariants.some((v) => CONTROL_CHAR_PATTERN.test(v))
    ) {
      return fallback;
    }
  }
  if (parsed.hash) {
    const hashVariants = safeBoundedDecode(parsed.hash);
    if (
      !hashVariants ||
      hashVariants.some((v) => CONTROL_CHAR_PATTERN.test(v))
    ) {
      return fallback;
    }
  }

  const normalized = `${parsed.pathname}${parsed.search}${parsed.hash}`;
  if (!normalized.startsWith("/") || normalized.startsWith("//")) {
    return fallback;
  }

  return normalized;
}
