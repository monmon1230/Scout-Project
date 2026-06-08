import jwt from "jsonwebtoken";

export function getUser(req) {
  const token = req.cookies.get("token")?.value;

  if (!token) return null;

  try {
    return jwt.verify(
      token,
      process.env.JWT_SECRET || "secret"
    );
  } catch (err) {
    return null;
  }
}