const jwt = require("jsonwebtoken");
const jose = require("jose");

const secretStr = "my_super_secret_key_123";
const secretUint8 = new TextEncoder().encode(secretStr);

const token = jwt.sign(
  { id: 1, email: "mina@gmail.com", role: "owner", is_verified: true },
  secretStr,
  { expiresIn: "7d" }
);

console.log("Token signed by jsonwebtoken:", token);

async function testJose() {
  try {
    const { payload } = await jose.jwtVerify(token, secretUint8);
    console.log("Verified successfully by jose! Payload:", payload);
  } catch (err) {
    console.error("Jose verification failed:", err);
  }
}

testJose();
