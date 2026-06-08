/**
 * ============================================
 * SHOPPING CART DATABASE SETUP
 * ============================================
 * 
 * This file contains the SQL query to create the cart table
 * Run this query in your database once to set up the shopping cart feature
 */

const setupQuery = `
-- Create cart table
CREATE TABLE IF NOT EXISTS cart (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  
  -- Ensure each user can only have one cart entry per product
  UNIQUE(user_id, product_id)
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_cart_user_id ON cart(user_id);
CREATE INDEX IF NOT EXISTS idx_cart_product_id ON cart(product_id);

-- Add trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_cart_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_cart_timestamp ON cart;
CREATE TRIGGER update_cart_timestamp
BEFORE UPDATE ON cart
FOR EACH ROW
EXECUTE FUNCTION update_cart_timestamp();
`;

console.log("Shopping Cart Database Setup");
console.log("============================");
console.log("\nRun the following SQL query in your PostgreSQL database:\n");
console.log(setupQuery);
console.log("\n\nSetup Instructions:");
console.log("1. Open your PostgreSQL client (pgAdmin, psql, etc.)");
console.log("2. Connect to your database");
console.log("3. Copy and paste the SQL query above");
console.log("4. Execute the query");
console.log("5. Your cart table is now ready!");

export default setupQuery;
