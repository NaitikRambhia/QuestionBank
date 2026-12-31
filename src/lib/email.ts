import { Resend } from "resend";

const FROM = process.env.EMAIL_FROM ?? "SAT Practice <onboarding@resend.dev>";
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export function passwordLink(token: string, purpose: "set_password" | "reset_password") {
  return `${APP_URL}/reset/${token}?purpose=${purpose}`;
}

/**
 * Sends the set/reset password email. Returns the link so the caller can show it
 * to the admin as a fallback when email isn't configured or fails.
 */
export async function sendPasswordEmail(
  to: string,
  purpose: "set_password" | "reset_password",
  token: string
): Promise<{ sent: boolean; link: string; error?: string }> {
  const link = passwordLink(token, purpose);
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { sent: false, link };

  const resend = new Resend(apiKey);
  const isSet = purpose === "set_password";
  const { error } = await resend.emails.send({
    from: FROM,
    to,
    subject: isSet ? "Set up your SAT Practice account" : "Reset your SAT Practice password",
    text: isSet
      ? `You've been given a SAT Practice account. Set your password here (link expires in 24 hours):\n\n${link}\n\nIf you weren't expecting this, ignore this email.`
      : `Reset your SAT Practice password here (link expires in 24 hours):\n\n${link}\n\nIf you didn't request this, ignore this email.`,
  });
  return { sent: !error, link, error: error?.message };
}
