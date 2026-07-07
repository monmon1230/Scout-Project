const jwt = require("jsonwebtoken");
const { Pool } = require("pg");
const fs = require("fs");
const path = require("path");

// Load env vars
const envPath = path.join(__dirname, "../.env.local");
let dbUrl = "postgresql://postgres:123@localhost:5432/scout_team";
let secretStr = "secret";

if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf8");
  const matchDb = envContent.match(/^DB_URL=(.+)$/m);
  if (matchDb) dbUrl = matchDb[1].trim();
  const matchSecret = envContent.match(/^JWT_SECRET=(.+)$/m);
  if (matchSecret) secretStr = matchSecret[1].trim();
}

const pool = new Pool({ connectionString: dbUrl });
const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiZW1haWwiOiJtaW5hQGdtYWlsLmNvbSIsInJvbGUiOiJvd25lciIsImlzX3ZlcmlmaWVkIjp0cnVlLCJpYXQiOjE3ODM0NTI4MjUsImV4cCI6MTc4NDA1NzYyNX0.JB4eCODES9W4Bti5TPsQCqGz4o6EbMUUq0k4Uw7ySS4";

async function testPageLogic() {
  try {
    console.log("Decoding token...");
    const decoded = jwt.verify(token, secretStr);
    console.log("Decoded:", decoded);

    console.log("Querying database...");
    const result = await pool.query(
      `SELECT id, name, email, role, profile_image, is_verified FROM users WHERE email = $1`,
      [decoded.email]
    );
    console.log("Database results count:", result.rows.length);
    if (result.rows.length > 0) {
      console.log("User details:", result.rows[0]);
    } else {
      console.log("No user found in DB!");
    }
  } catch (err) {
    console.error("Home page logic error:", err);
  } finally {
    pool.end();
  }
}

testPageLogic();
