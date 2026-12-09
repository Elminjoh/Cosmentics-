import "server-only";

// Email via Resend (https://resend.com). Without RESEND_API_KEY, emails are
// printed to the server console instead, so development works offline.

export type EmailAttachment = { filename: string; content: string; contentType?: string };

export type Email = {
  to: string | string[];
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  attachments?: EmailAttachment[];
};

export function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export async function sendEmail(email: Email) {
  const to = (Array.isArray(email.to) ? email.to : [email.to]).filter(Boolean);
  if (to.length === 0) return;

  if (!emailConfigured()) {
    console.info(
      `\n[email:dev] ── not sent (RESEND_API_KEY / EMAIL_FROM not set) ──\nTo: ${to.join(", ")}\nSubject: ${email.subject}\n${email.text}\n${
        email.attachments?.length ? `Attachments: ${email.attachments.map((a) => a.filename).join(", ")}\n` : ""
      }`,
    );
    return;
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to,
      subject: email.subject,
      html: email.html,
      text: email.text,
      reply_to: email.replyTo || undefined,
      attachments: email.attachments?.map((a) => ({
        filename: a.filename,
        content: Buffer.from(a.content).toString("base64"),
        content_type: a.contentType,
      })),
    }),
  });
  if (!res.ok) {
    console.error("[email] Resend error", res.status, await res.text());
  }
}

/** Never let a failed email break a booking. */
export async function sendEmailSafe(email: Email) {
  try {
    await sendEmail(email);
  } catch (err) {
    console.error("[email] failed to send", err);
  }
}
