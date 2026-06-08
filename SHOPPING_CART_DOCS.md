# 🛒 Shopping Cart Feature Documentation

## Overview
The shopping cart feature allows users to add products to their cart, manage quantities, and view their orders. Products are stored in the database, and each user has their own cart.

---

## 📋 Components

### 1. **Card Component** (`src/app/Components/Card.jsx`)
Updated to include:
- ✅ Shopping cart button (`FaShoppingCart` icon)
- ✅ Click handler to add products to cart
- ✅ Toast notification on success/error
- ✅ Loading state while adding to cart

**Key Features:**
- Requires user login to add items
- Automatic redirect to login if not authenticated
- Instant feedback with notifications
- Prevents duplicate submissions

---

### 2. **Cart API** (`src/app/api/cart/route.js`)
Provides 4 endpoints:

#### **POST** `/api/cart`
Adds a product to user's cart
```javascript
{
  productId: number,
  quantity: number (default: 1)
}
```
- Returns: Cart item with id
- Auto-updates quantity if item already exists

#### **GET** `/api/cart`
Fetches all cart items for logged-in user
- Returns: Array of cart items with product details (name, price, image, category)
- Joins with products table for complete info

#### **PUT** `/api/cart`
Updates quantity of cart item
```javascript
{
  id: number (cart item id),
  quantity: number
}
```
- Quantity 0 or less: Automatically removes item
- Returns: Updated cart item

#### **DELETE** `/api/cart?id={cartId}`
Removes item from cart
- Returns: Confirmation message
- Verifies ownership before deletion

---

### 3. **Shopping Page** (`src/app/shopping/page.js`)
Full-featured shopping cart interface with:

**Features:**
- ✅ Display all cart items with product images
- ✅ Quantity controls (+ / - buttons)
- ✅ Remove item functionality
- ✅ Real-time price calculations
- ✅ Tax calculation (10%)
- ✅ Order summary sidebar
- ✅ Continue shopping button
- ✅ Proceed to checkout button
- ✅ Empty cart state with link to products
- ✅ Toast notifications for actions

**Layout:**
- Left: Cart items with quantity controls
- Right: Order summary with totals
- Responsive design (1 column mobile, 2 columns desktop)

---

### 4. **NavBar Updates** (`src/app/Components/NavBar.jsx`)
Added:
- ✅ Shopping cart icon link in desktop menu
- ✅ Shopping cart link in mobile menu
- ✅ Only visible when user is logged in

---

## 🗄️ Database Setup

### Create Cart Table
Run this SQL query in your PostgreSQL database:

```sql
CREATE TABLE IF NOT EXISTS cart (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, product_id)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_cart_user_id ON cart(user_id);
CREATE INDEX IF NOT EXISTS idx_cart_product_id ON cart(product_id);

-- Auto-update timestamp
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
```

---

## 🔄 How It Works

### Adding to Cart Flow
1. User clicks shopping cart icon on product card
2. Component checks if user is logged in
3. If not logged in → Redirect to login page
4. If logged in → Send POST request to `/api/cart`
5. API checks if product exists
6. If item already in cart → Update quantity
7. If new item → Insert into cart
8. Show success notification

### Viewing Cart Flow
1. User clicks shopping cart icon in NavBar
2. Navigate to `/shopping` page
3. Page fetches cart items with GET `/api/cart`
4. Display items with product details, quantities, and prices
5. Show order summary with subtotal, tax, and total

### Updating Quantity Flow
1. User clicks +/- buttons on cart item
2. Send PUT request to `/api/cart` with new quantity
3. API updates the quantity in database
4. If quantity ≤ 0, item is automatically removed
5. Update UI with new totals

### Removing Item Flow
1. User clicks trash icon on cart item
2. Send DELETE request to `/api/cart?id={cartId}`
3. API verifies user ownership
4. Remove item from database
5. Update cart display

---

## 🎨 Styling

All components use:
- **Color Scheme**: Green theme (emerald, green, teal)
- **Framework**: Tailwind CSS
- **Components**: Reusable, responsive design
- **Icons**: React Icons (FaShoppingCart, FaTrash, FaPlus, FaMinus, etc.)

---

## 🔐 Security Features

✅ **Authentication Required**
- All cart endpoints require valid JWT token
- Token extracted from cookies

✅ **Ownership Verification**
- Users can only access/modify their own cart
- Database constraints ensure data isolation

✅ **Input Validation**
- Product existence check before adding
- Quantity validation

✅ **Cascade Delete**
- User deletion automatically removes their cart items
- Product deletion automatically removes from all carts

---

## 📱 Responsive Design

- **Mobile**: Single column layout, full-width
- **Tablet**: Grid adjusts to 2 columns
- **Desktop**: 3-column grid (products + form + sidebar)

---

## 🚀 Usage Examples

### Add Product to Cart (Frontend)
```javascript
const response = await fetch("/api/cart", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  credentials: "include",
  body: JSON.stringify({
    productId: 5,
    quantity: 2,
  }),
});
```

### Fetch Cart Items (Frontend)
```javascript
const response = await fetch("/api/cart", {
  method: "GET",
  credentials: "include",
});
const data = await response.json();
console.log(data.cart); // Array of cart items
```

### Update Quantity (Frontend)
```javascript
const response = await fetch("/api/cart", {
  method: "PUT",
  headers: { "Content-Type": "application/json" },
  credentials: "include",
  body: JSON.stringify({
    id: 3, // cart item id
    quantity: 5,
  }),
});
```

### Remove Item (Frontend)
```javascript
const response = await fetch("/api/cart?id=3", {
  method: "DELETE",
  credentials: "include",
});
```

---

## 📊 Cart Item Data Structure

```javascript
{
  id: 1,
  user_id: 5,
  product_id: 12,
  quantity: 2,
  name: "Product Name",
  price: 29.99,
  image: "https://...",
  category: "Electronics",
  created_at: "2026-06-04T10:30:00Z",
  updated_at: "2026-06-04T10:30:00Z"
}
```

---

## 🎯 Next Steps (Future Enhancements)

- [ ] Checkout page with payment integration
- [ ] Order history page
- [ ] Wishlist feature
- [ ] Apply coupon codes
- [ ] Save for later feature
- [ ] Cart persistence across sessions
- [ ] Email notifications
- [ ] Inventory management
- [ ] Order tracking

---

## ⚠️ Important Notes

1. **Database Setup Required**: Must run the SQL setup query before using cart features
2. **User Must Be Logged In**: All cart operations require authentication
3. **Price Calculation**: Tax is calculated at 10% (can be modified in shopping page)
4. **Auto-Quantity Update**: If adding same product twice, quantity increases instead of creating duplicate
5. **Empty Cart State**: Shows friendly message with link to continue shopping

---

## 📞 Support

If you encounter any issues:
1. Check browser console for error messages
2. Verify JWT token is set in cookies
3. Ensure cart table exists in database
4. Check that user is logged in
5. Verify products exist in products table

---

**Last Updated**: June 4, 2026
**Version**: 1.0
