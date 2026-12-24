export type McpErrorCode =
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "VALIDATION_ERROR"
  | "NOT_FOUND"
  | "DUPLICATE_PENDING"
  | "RATE_LIMITED"
  | "SERVICE_UNAVAILABLE"
  | "INTERNAL_ERROR";

export interface SafeMcpErrorPayload {
  ok: false;
  code: McpErrorCode;
  message: string;
}

const DEFAULT_MESSAGES: Record<McpErrorCode, string> = {
  UNAUTHORIZED: "Authentication is required to perform this action.",
  FORBIDDEN: "You do not have permission to perform this action.",
  VALIDATION_ERROR: "One or more provided inputs are invalid.",
  NOT_FOUND: "The requested resource was not found.",
  DUPLICATE_PENDING:
    "You already have an active submission for this product domain.",
  RATE_LIMITED: "Too many requests. Please wait before trying again.",
  SERVICE_UNAVAILABLE: "This service is temporarily unavailable.",
  INTERNAL_ERROR: "An unexpected error occurred while processing the request.",
};

export class McpSafeError extends Error {
  readonly code: McpErrorCode;

  constructor(code: McpErrorCode, message?: string) {
    super(message ?? DEFAULT_MESSAGES[code]);
    this.name = "McpSafeError";
    this.code = code;
  }
}

/**
 * Converts any thrown error into a safe client-facing error payload
 * without exposing stack traces, SQL errors, or secrets.
 */
export function toSafeMcpError(error: unknown): SafeMcpErrorPayload {
  if (error instanceof McpSafeError) {
    return {
      ok: false,
      code: error.code,
      message: error.message,
    };
  }

  return {
    ok: false,
    code: "INTERNAL_ERROR",
    message: DEFAULT_MESSAGES.INTERNAL_ERROR,
  };
}
