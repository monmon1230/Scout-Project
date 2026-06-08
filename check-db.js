const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'scout_team',
  password: '123',
  port: 5432,
});

pool.query(
  'SELECT column_name, data_type FROM information_schema.columns WHERE table_name = $1 ORDER BY ordinal_position',
  ['users'],
  (err, res) => {
    if (err) {
      console.error('Database error:', err);
    } else {
      console.log('\n=== Users Table Columns ===');
      res.rows.forEach((row) => {
        console.log(`${row.column_name}: ${row.data_type}`);
      });
    }
    pool.end();
  }
);
