const jose = require("jose");
const fs = require("fs");
const path = require("path");

// Load .env.local manually
const envPath = path.join(__dirname, "../.env.local");
let secretStr = "secret";

if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf8");
  const match = envContent.match(/^JWT_SECRET=(.+)$/m);
  if (match && match[1]) {
    secretStr = match[1].trim();
  }
}

const secretUint8 = new TextEncoder().encode(secretStr);
const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiZW1haWwiOiJtaW5hQGdtYWlsLmNvbSIsInJvbGUiOiJvd25lciIsImlzX3ZlcmlmaWVkIjp0cnVlLCJpYXQiOjE3ODM0NTI4MjUsImV4cCI6MTc4NDA1NzYyNX0.JB4eCODES9W4Bti5TPsQCqGz4o6EbMUUq0k4Uw7ySS4";

async function test() {
  try {
    console.log("Secret loaded:", secretStr);
    const { payload } = await jose.jwtVerify(token, secretUint8);
    console.log("Verified! Payload:", payload);
  } catch (err) {
    console.error("Jose verification failed:", err);
  }
}

test();
