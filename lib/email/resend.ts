export interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
}

export interface SendEmailResult {
  sent: boolean;
  reason?: string;
}

/**
 * Server-only Resend email adapter.
 * Safely skips sending if RESEND_API_KEY is not configured.
 */
export async function sendTransactionalEmail(
  params: SendEmailParams
): Promise<SendEmailResult> {
  if (typeof window !== "undefined") {
    throw new Error("sendTransactionalEmail must only run on the server.");
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { sent: false, reason: "RESEND_API_KEY not configured" };
  }

  const from =
    process.env.EMAIL_FROM ?? "NaijaDirectory <noreply@naijadirectory.ng>";

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        html: params.html,
      }),
    });

    if (!response.ok) {
      return { sent: false, reason: `Resend HTTP ${response.status}` };
    }

    return { sent: true };
  } catch {
    return { sent: false, reason: "Network error sending email" };
  }
}
