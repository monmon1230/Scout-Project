import nodemailer from "nodemailer";

const emailUser = process.env.EMAIL_USER;
const emailPass = process.env.EMAIL_PASS;
const emailHost = process.env.EMAIL_HOST || "smtp.gmail.com";
const emailPort = Number(process.env.EMAIL_PORT || 465);
const emailSecure = process.env.EMAIL_SECURE !== "false";

if (!emailUser || !emailPass) {
  throw new Error("EMAIL_USER and EMAIL_PASS must be defined in environment variables.");
}

const transporter = nodemailer.createTransport({
  host: emailHost,
  port: emailPort,
  secure: emailSecure,
  auth: {
    user: emailUser,
    pass: emailPass,
  },
});

export async function sendVerificationEmail(email, code) {
  try {
    console.log("Sending verification email to:", email);
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || emailUser,
      to: email,
      subject: "Verify Your Scout Account",
      html: `
        <div style="font-family: Arial, sans-serif; color: #111;">
          <h2 style="color: #0f766e;">Your verification code</h2>
          <p>Use the code below to verify your email address:</p>
          <div style="font-size: 2rem; letter-spacing: 0.3rem; margin: 24px 0; font-weight: bold;">
            ${code}
          </div>
          <p>This code expires in 15 minutes.</p>
        </div>
      `,
    });

    console.log("Email send result:", info.messageId || info.response);
    return info;
  } catch (error) {
    console.error("Email send failed:", error);
    throw new Error(error?.message || "Failed to send verification email.");
  }
}

export async function sendForgotPasswordEmail(email, token) {
  try {
    console.log("Sending forgot password email to:", email);
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const resetLink = `${appUrl}/reset-password?token=${token}`;
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || emailUser,
      to: email,
      subject: "Reset Your Scout Password",
      html: `
        <div style="font-family: Arial, sans-serif; color: #111; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px;">
          <h2 style="color: #0f766e; text-align: center;">Reset Your Password</h2>
          <p>We received a request to reset your password. Click the button below to set a new password:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetLink}" style="background-color: #0f766e; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
              Reset Password
            </a>
          </div>
          <p style="font-size: 0.875rem; color: #64748b;">This link will expire in 1 hour. If you did not make this request, you can safely ignore this email.</p>
        </div>
      `,
    });

    console.log("Forgot password email sent:", info.messageId || info.response);
    return info;
  } catch (error) {
    console.error("Forgot password email failed:", error);
    throw new Error(error?.message || "Failed to send reset link.");
  }
}
