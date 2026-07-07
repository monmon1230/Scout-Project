const { Pool } = require('pg');
const pool = new Pool({
  connectionString: 'postgresql://postgres:123@localhost:5432/scout_team'
});

const query = `
  SELECT table_name, column_name, data_type, is_nullable
  FROM information_schema.columns 
  WHERE table_schema = 'public'
  ORDER BY table_name, ordinal_position;
`;

pool.query(query, (err, res) => {
  if (err) {
    console.error(err);
  } else {
    const tables = {};
    res.rows.forEach(row => {
      if (!tables[row.table_name]) tables[row.table_name] = [];
      tables[row.table_name].push(`${row.column_name} (${row.data_type}, ${row.is_nullable === 'YES' ? 'null' : 'not null'})`);
    });
    console.log(JSON.stringify(tables, null, 2));
  }
  pool.end();
});
