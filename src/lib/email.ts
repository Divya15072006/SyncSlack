import { Resend } from "resend";

const resendApiKey = process.env.RESEND_API_KEY;
const emailFrom = process.env.EMAIL_FROM || "onboarding@resend.dev";

export async function sendPasswordResetEmail(to: string, resetUrl: string) {
  if (!resendApiKey) {
    console.warn("RESEND_API_KEY is not set. Logging reset link instead:");
    console.log("Password reset link:", resetUrl);
    return { sent: false, reason: "missing_api_key" as const };
  }

  const resend = new Resend(resendApiKey);

  const { error } = await resend.emails.send({
    from: emailFrom,
    to,
    subject: "Reset your password",
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="margin: 0 0 12px; color: #0f172a; font-size: 20px;">Reset your password</h2>
        <p style="margin: 0 0 20px; color: #475569; font-size: 14px; line-height: 1.5;">
          We received a request to reset the password for your account. Click the button below to choose a new password. This link expires in 1 hour.
        </p>
        <a
          href="${resetUrl}"
          style="display: inline-block; background-color: #059669; color: #ffffff; text-decoration: none; padding: 10px 20px; border-radius: 8px; font-size: 14px; font-weight: 600;"
        >
          Reset Password
        </a>
        <p style="margin: 20px 0 0; color: #64748b; font-size: 12px; line-height: 1.5;">
          If you didn't request this, you can safely ignore this email.
        </p>
      </div>
    `,
    text: `Reset your password by opening this link (expires in 1 hour): ${resetUrl}`,
  });

  if (error) {
    console.error("Resend email error:", error);
    return { sent: false, reason: error.message };
  }

  return { sent: true };
}