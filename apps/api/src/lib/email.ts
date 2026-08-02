import { Resend } from "resend";
import { env } from "../env.js";

export type EmailMessage = {
  to: string;
  subject: string;
  text?: string;
  html?: string;
};

/**
 * Send an email via Resend when RESEND_API_KEY is set.
 * Without a key, logs the full message (OTP / invitation link) with a
 * "[email:fallback]" prefix so the OTP flow stays testable locally.
 */
export async function sendEmail(message: EmailMessage): Promise<void> {
  if (!env.resendApiKey) {
    console.log(
      "[email:fallback]",
      JSON.stringify(
        {
          to: message.to,
          subject: message.subject,
          text: message.text,
          html: message.html,
        },
        null,
        2,
      ),
    );
    return;
  }

  const resend = new Resend(env.resendApiKey);
  const base = { from: env.resendFrom, to: message.to, subject: message.subject };
  const { error } = message.html
    ? await resend.emails.send({ ...base, html: message.html, text: message.text })
    : await resend.emails.send({ ...base, text: message.text ?? "" });

  if (error) {
    throw new Error(`Resend failed to deliver email to ${message.to}: ${error.message}`);
  }
}
