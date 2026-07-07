const { Pool } = require('pg');
const pool = new Pool({
  connectionString: 'postgresql://postgres:123@127.0.0.1:5432/scout_team'
});

pool.query("SELECT * FROM friends", (err, res) => {
  if (err) {
    console.error(err);
  } else {
    console.log("Friends table records:", res.rows);
  }
  pool.end();
});
