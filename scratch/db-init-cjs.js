const { Pool } = require("pg");
const fs = require("fs");
const path = require("path");

// Load .env.local manually
const envPath = path.join(__dirname, "../.env.local");
let dbUrl = "postgresql://postgres:123@localhost:5432/scout_team";

if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf8");
  const match = envContent.match(/^DB_URL=(.+)$/m);
  if (match && match[1]) {
    dbUrl = match[1].trim();
  }
}

console.log("Connecting to:", dbUrl);

const pool = new Pool({
  connectionString: dbUrl,
});

const setupQueries = [
  // 1. Modify users table
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'active';`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_token VARCHAR(255);`,
  `ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_token_expires TIMESTAMP;`,

  // 2. Modify products table
  `ALTER TABLE products ADD COLUMN IF NOT EXISTS stock INTEGER DEFAULT 0;`,
  `ALTER TABLE products ADD COLUMN IF NOT EXISTS discount NUMERIC DEFAULT 0;`,
  `ALTER TABLE products ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'active';`,

  // 3. Create wishlists table
  `CREATE TABLE IF NOT EXISTS wishlists (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, product_id)
  );`,

  // 4. Create friends table
  `CREATE TABLE IF NOT EXISTS friends (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    friend_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'accepted', 'rejected', 'blocked'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, friend_id)
  );`,

  // 5. Create groups table
  `CREATE TABLE IF NOT EXISTS groups (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    image_url TEXT,
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );`,

  // 6. Create group_members table
  `CREATE TABLE IF NOT EXISTS group_members (
    id SERIAL PRIMARY KEY,
    group_id INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(50) DEFAULT 'member', -- 'owner', 'member'
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(group_id, user_id)
  );`,

  // 7. Create messages table
  `CREATE TABLE IF NOT EXISTS messages (
    id SERIAL PRIMARY KEY,
    sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    receiver_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    group_id INTEGER REFERENCES groups(id) ON DELETE CASCADE,
    content TEXT,
    image_url TEXT,
    file_url TEXT,
    is_seen BOOLEAN DEFAULT FALSE,
    is_delivered BOOLEAN DEFAULT FALSE,
    parent_message_id INTEGER REFERENCES messages(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chat_target_check CHECK (
      (receiver_id IS NOT NULL AND group_id IS NULL) OR
      (receiver_id IS NULL AND group_id IS NOT NULL)
    )
  );`,

  // 8. Create message_reactions table
  `CREATE TABLE IF NOT EXISTS message_reactions (
    id SERIAL PRIMARY KEY,
    message_id INTEGER NOT NULL REFERENCES messages(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reaction VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(message_id, user_id)
  );`,

  // 9. Create attendance_members table
  `CREATE TABLE IF NOT EXISTS attendance_members (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    phone_number VARCHAR(50),
    church_service VARCHAR(255),
    team VARCHAR(255),
    notes TEXT,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );`,

  // 10. Create attendance_events table
  `CREATE TABLE IF NOT EXISTS attendance_events (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    event_date DATE NOT NULL,
    type VARCHAR(50) DEFAULT 'Service', -- 'Service', 'Meeting', etc.
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );`,

  // 11. Create attendance_records table
  `CREATE TABLE IF NOT EXISTS attendance_records (
    id SERIAL PRIMARY KEY,
    event_id INTEGER NOT NULL REFERENCES attendance_events(id) ON DELETE CASCADE,
    member_id INTEGER NOT NULL REFERENCES attendance_members(id) ON DELETE CASCADE,
    check_in_time TIMESTAMP,
    check_out_time TIMESTAMP,
    status VARCHAR(50) DEFAULT 'present', -- 'present', 'absent'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(event_id, member_id)
  );`,

  // 12. Create orders table
  `CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    total_amount NUMERIC NOT NULL,
    status VARCHAR(50) DEFAULT 'Pending', -- 'Pending', 'Paid', 'Shipped', 'Delivered', 'Cancelled'
    shipping_address TEXT,
    phone_number VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );`,

  // 13. Create order_items table
  `CREATE TABLE IF NOT EXISTS order_items (
    id SERIAL PRIMARY KEY,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL DEFAULT 1,
    price NUMERIC NOT NULL
  );`,

  // 14. Create payments table
  `CREATE TABLE IF NOT EXISTS payments (
    id SERIAL PRIMARY KEY,
    payment_id VARCHAR(255) UNIQUE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    amount NUMERIC NOT NULL,
    order_id INTEGER REFERENCES orders(id) ON DELETE SET NULL,
    booking_id INTEGER REFERENCES bookings(id) ON DELETE SET NULL,
    method VARCHAR(100) NOT NULL, -- 'Cash', 'Visa', 'MasterCard', 'Vodafone Cash', 'InstaPay', 'Bank Transfer'
    status VARCHAR(50) DEFAULT 'Pending', -- 'Pending', 'Paid', 'Failed', 'Refunded'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );`,

  // 15. Create notifications table
  `CREATE TABLE IF NOT EXISTS notifications (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(100) NOT NULL, -- 'friend_request', 'new_message', 'booking_confirmed', 'product_purchased', 'payment_success', 'attendance_reminder'
    content TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );`
];

async function runMigration() {
  console.log("Starting Database Migration...");
  for (let i = 0; i < setupQueries.length; i++) {
    try {
      await pool.query(setupQueries[i]);
      console.log(`Executed query ${i + 1}/${setupQueries.length} successfully.`);
    } catch (err) {
      console.error(`Error executing query ${i + 1}:`, err.message);
    }
  }
  console.log("Database Migration Finished.");
  pool.end();
}

runMigration().catch((err) => {
  console.error("Migration execution failed:", err);
  pool.end();
});
