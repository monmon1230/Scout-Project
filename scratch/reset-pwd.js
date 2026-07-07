const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({
  connectionString: 'postgresql://postgres:123@localhost:5432/scout_team'
});

async function reset() {
  const hash = await bcrypt.hash('123456', 10);
  await pool.query("UPDATE users SET password = $1 WHERE email = 'mina@gmail.com'", [hash]);
  console.log("Password for mina@gmail.com reset to 123456 successfully");
  pool.end();
}

reset().catch(console.error);
