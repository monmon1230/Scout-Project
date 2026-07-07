const { Pool } = require('pg');
const pool = new Pool({
  connectionString: 'postgresql://postgres:123@127.0.0.1:5432/scout_team'
});

async function makeFriends() {
  // Check if relationship already exists
  const res = await pool.query(
    "SELECT * FROM friends WHERE (user_id = 1 AND friend_id = 2) OR (user_id = 2 AND friend_id = 1)"
  );

  if (res.rows.length > 0) {
    await pool.query("UPDATE friends SET status = 'accepted' WHERE id = $1", [res.rows[0].id]);
    console.log("Updated existing friendship to accepted.");
  } else {
    await pool.query("INSERT INTO friends (user_id, friend_id, status) VALUES (1, 2, 'accepted')");
    console.log("Created a new accepted friendship between User 1 and User 2.");
  }
  pool.end();
}

makeFriends().catch(console.error);
