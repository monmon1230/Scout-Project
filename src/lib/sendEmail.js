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
