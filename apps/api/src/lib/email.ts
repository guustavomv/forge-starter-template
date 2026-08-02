import { Resend } from "resend";
import { env } from "../env.js";

export type EmailMessage = {
  to: string;
  subject: string;
  /** Plain-text body — used when no template is given, and as the fallback log. */
  text: string;
  /**
   * Published Resend template to render the email with. When set (and a
   * RESEND_API_KEY exists), the template is sent instead of the text body.
   */
  template?: {
    id: string;
    variables?: Record<string, string | number>;
  };
};

/**
 * Send an email via Resend when RESEND_API_KEY is set.
 * Without a key, logs the full message (OTP / invitation link) with a
 * "[email:fallback]" prefix so the OTP flow stays testable locally. That
 * fallback prints secrets, so it is refused outside development.
 */
export async function sendEmail(message: EmailMessage): Promise<void> {
  if (!env.resendApiKey) {
    if (env.nodeEnv === "production") {
      throw new Error(
        "RESEND_API_KEY não configurado: envio de e-mail indisponível.",
      );
    }
    console.log(
      "[email:fallback]",
      JSON.stringify(
        {
          to: message.to,
          subject: message.subject,
          text: message.text,
          template: message.template,
        },
        null,
        2,
      ),
    );
    return;
  }

  const resend = new Resend(env.resendApiKey);
  const { error } = message.template
    ? await resend.emails.send({
        from: env.resendFrom,
        to: message.to,
        subject: message.subject,
        template: message.template,
      })
    : await resend.emails.send({
        from: env.resendFrom,
        to: message.to,
        subject: message.subject,
        text: message.text,
      });

  if (error) {
    throw new Error(`Resend failed to deliver email to ${message.to}: ${error.message}`);
  }
}
