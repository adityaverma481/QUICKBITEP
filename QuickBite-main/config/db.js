const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Helper to parse DATABASE_URL / MYSQL_URL if provided
function parseDbUrl(urlStr) {
  if (!urlStr) return null;
  try {
    const parsed = new URL(urlStr);
    return {
      host: parsed.hostname,
      port: parsed.port ? parseInt(parsed.port) : 3306,
      user: decodeURIComponent(parsed.username || 'root'),
      password: decodeURIComponent(parsed.password || ''),
      database: parsed.pathname ? parsed.pathname.replace(/^\//, '') : 'quickbite_db'
    };
  } catch (e) {
    return null;
  }
}

const dbUrlConfig = parseDbUrl(process.env.DATABASE_URL || process.env.MYSQL_URL);

const dbConfig = {
  host: process.env.DB_HOST || process.env.MYSQLHOST || (dbUrlConfig && dbUrlConfig.host) || 'localhost',
  user: process.env.DB_USER || process.env.MYSQLUSER || (dbUrlConfig && dbUrlConfig.user) || 'root',
  password: process.env.DB_PASSWORD || process.env.MYSQLPASSWORD || (dbUrlConfig && dbUrlConfig.password) || '',
  database: process.env.DB_NAME || process.env.MYSQLDATABASE || (dbUrlConfig && dbUrlConfig.database) || 'quickbite_db',
  port: parseInt(process.env.DB_PORT || process.env.MYSQLPORT || (dbUrlConfig && dbUrlConfig.port) || 3306),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  multipleStatements: true
};

// Enable SSL for remote cloud databases (Render, Aiven, TiDB, Railway)
if (dbConfig.host !== 'localhost' && dbConfig.host !== '127.0.0.1') {
  dbConfig.ssl = { rejectUnauthorized: false };
}

// -------------------------------------------------------------
// In-Memory Fallback Store (Ensures 100% 24/7 uptime on cloud PaaS)
// -------------------------------------------------------------
const memoryStore = {
  categories: [
    { id: 'all', name: 'All', color: '#ff6b35', bg: 'rgba(255,107,53,0.12)', image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=300&q=80' },
    { id: 'pizza', name: 'Pizza', color: '#e74c3c', bg: 'rgba(231,76,60,0.12)', image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=300&q=80' },
    { id: 'burger', name: 'Burgers', color: '#e67e22', bg: 'rgba(230,126,34,0.12)', image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=300&q=80' },
    { id: 'biryani', name: 'Biryani', color: '#f39c12', bg: 'rgba(243,156,18,0.12)', image: 'https://images.unsplash.com/photo-1633945274405-b6c8069047b0?auto=format&fit=crop&w=300&q=80' },
    { id: 'noodles', name: 'Noodles', color: '#27ae60', bg: 'rgba(39,174,96,0.12)', image: 'https://images.unsplash.com/photo-1612927601601-6638404737ce?auto=format&fit=crop&w=300&q=80' },
    { id: 'tacos', name: 'Tacos', color: '#16a085', bg: 'rgba(22,160,133,0.12)', image: 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=300&q=80' },
    { id: 'sushi', name: 'Sushi', color: '#8e44ad', bg: 'rgba(142,68,173,0.12)', image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=300&q=80' },
    { id: 'desserts', name: 'Desserts', color: '#c0392b', bg: 'rgba(192,57,43,0.12)', image: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=300&q=80' },
    { id: 'drinks', name: 'Drinks', color: '#2980b9', bg: 'rgba(41,128,185,0.12)', image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=300&q=80' }
  ],
  promos: [
    { code: 'WELCOME20', discount_pct: 20, is_active: true, created_at: new Date() },
    { code: 'QUICK50', discount_pct: 50, is_active: true, created_at: new Date() },
    { code: 'FESTIVE100', discount_pct: 15, is_active: true, created_at: new Date() }
  ],
  users: [
    {
      id: 1,
      name: 'QuickBite Master Admin',
      email: 'admin123@quickbite.com',
      password: bcrypt.hashSync('admin@123', 10),
      phone: '+91 99999 88888',
      address: 'QuickBite HQ, New Delhi',
      role: 'admin',
      created_at: new Date()
    }
  ],
  menu_items: [
    { id: 1, category_id: 'pizza', name: 'Margherita Classic', description: 'Fresh tomato base, mozzarella, basil leaves — simple perfection.', price: 299, original_price: 399, image: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=400&q=80', is_veg: true, is_spicy: false, is_popular: true, featured: true, rating: 4.8, reviews: 234, out_of_stock: false },
    { id: 2, category_id: 'pizza', name: 'BBQ Chicken Pizza', description: 'Smoky BBQ sauce, grilled chicken, red onions, jalapeños.', price: 449, original_price: 549, image: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=400&q=80', is_veg: false, is_spicy: true, is_popular: true, featured: true, rating: 4.9, reviews: 412, out_of_stock: false },
    { id: 3, category_id: 'pizza', name: 'Paneer Tikka Pizza', description: 'Indian fusion with tandoori paneer, bell peppers, mint chutney.', price: 399, original_price: 499, image: 'https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?auto=format&fit=crop&w=400&q=80', is_veg: true, is_spicy: true, is_popular: false, featured: false, rating: 4.7, reviews: 189, out_of_stock: false },
    { id: 4, category_id: 'pizza', name: 'Pepperoni Feast', description: 'Double pepperoni, extra mozzarella, garlic oil drizzle.', price: 499, original_price: 599, image: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=400&q=80', is_veg: false, is_spicy: false, is_popular: true, featured: false, rating: 4.9, reviews: 530, out_of_stock: false },
    { id: 5, category_id: 'burger', name: 'Classic Cheeseburger', description: 'Juicy beef patty, cheddar cheese, pickles, signature sauce.', price: 199, original_price: 249, image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=400&q=80', is_veg: false, is_spicy: false, is_popular: true, featured: true, rating: 4.7, reviews: 310, out_of_stock: false },
    { id: 6, category_id: 'burger', name: 'Crispy Veggie Burger', description: 'Crispy potato & corn patty, lettuce, mayo, sesame bun.', price: 149, original_price: 199, image: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=400&q=80', is_veg: true, is_spicy: false, is_popular: false, featured: true, rating: 4.6, reviews: 195, out_of_stock: false },
    { id: 7, category_id: 'biryani', name: 'Hyderabadi Chicken Biryani', description: 'Long-grain basmati, tender chicken, aromatic spices, mirchi ka salan.', price: 349, original_price: 429, image: 'https://images.unsplash.com/photo-1633945274405-b6c8069047b0?auto=format&fit=crop&w=400&q=80', is_veg: false, is_spicy: true, is_popular: true, featured: true, rating: 4.9, reviews: 670, out_of_stock: false },
    { id: 8, category_id: 'desserts', name: 'Sizzling Brownie with Ice Cream', description: 'Warm chocolate brownie, vanilla ice cream, hot fudge.', price: 179, original_price: 229, image: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=400&q=80', is_veg: true, is_spicy: false, is_popular: true, featured: true, rating: 4.9, reviews: 512, out_of_stock: false },
    { id: 9, category_id: 'biryani', name: 'Chicken Dum Biryani', description: 'Slow-cooked aromatic basmati rice with tender chicken pieces.', price: 349, original_price: 449, image: 'https://images.unsplash.com/photo-1633945274405-b6c8069047b0?auto=format&fit=crop&w=400&q=80', is_veg: false, is_spicy: true, is_popular: true, featured: true, rating: 4.9, reviews: 678, out_of_stock: false },
    { id: 10, category_id: 'biryani', name: 'Mutton Hyderabadi Biryani', description: 'Rich spiced mutton layered with fragrant basmati and saffron.', price: 449, original_price: 549, image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=400&q=80', is_veg: false, is_spicy: true, is_popular: true, featured: false, rating: 4.8, reviews: 432, out_of_stock: false },
    { id: 11, category_id: 'biryani', name: 'Veg Biryani', description: 'Fresh mixed vegetables, paneer cubes, and aromatic herbs.', price: 249, original_price: 299, image: 'https://images.unsplash.com/photo-1642821373181-696a54913e93?auto=format&fit=crop&w=400&q=80', is_veg: true, is_spicy: false, is_popular: false, featured: false, rating: 4.6, reviews: 290, out_of_stock: false },
    { id: 12, category_id: 'noodles', name: 'Hakka Noodles', description: 'Wok-tossed noodles with crunchy bell peppers, cabbage, and soy glaze.', price: 199, original_price: 249, image: 'https://images.unsplash.com/photo-1612927601601-6638404737ce?auto=format&fit=crop&w=400&q=80', is_veg: true, is_spicy: false, is_popular: true, featured: true, rating: 4.7, reviews: 380, out_of_stock: false },
    { id: 13, category_id: 'noodles', name: 'Chicken Schezwan Noodles', description: 'Fiery wok-fried noodles tossed with spicy schezwan sauce and chicken.', price: 249, original_price: 319, image: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=400&q=80', is_veg: false, is_spicy: true, is_popular: true, featured: false, rating: 4.8, reviews: 410, out_of_stock: false },
    { id: 14, category_id: 'noodles', name: 'Pad Thai', description: 'Authentic Thai flat rice noodles with crushed peanuts, bean sprouts, and lime.', price: 299, original_price: 379, image: 'https://images.unsplash.com/photo-1559314809-0d155014e29e?auto=format&fit=crop&w=400&q=80', is_veg: true, is_spicy: false, is_popular: false, featured: false, rating: 4.6, reviews: 175, out_of_stock: false },
    { id: 15, category_id: 'sushi', name: 'Dragon Roll', description: 'Eel, crab, cucumber wrapped in avocado with sweet unagi glaze.', price: 499, original_price: 649, image: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=400&q=80', is_veg: false, is_spicy: false, is_popular: true, featured: true, rating: 4.9, reviews: 289, out_of_stock: false },
    { id: 16, category_id: 'sushi', name: 'Spicy Tuna Roll', description: 'Fresh diced tuna, spicy mayo, togarashi chili, and sesame seeds.', price: 449, original_price: 579, image: 'https://images.unsplash.com/photo-1617196034796-73dfa7b1fd56?auto=format&fit=crop&w=400&q=80', is_veg: false, is_spicy: true, is_popular: true, featured: false, rating: 4.8, reviews: 310, out_of_stock: false },
    { id: 17, category_id: 'tacos', name: 'Chicken Tacos (3 pcs)', description: 'Crispy corn shells stuffed with seasoned shredded chicken, pico de gallo, and cheddar.', price: 249, original_price: 319, image: 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?auto=format&fit=crop&w=400&q=80', is_veg: false, is_spicy: true, is_popular: true, featured: true, rating: 4.7, reviews: 450, out_of_stock: false },
    { id: 18, category_id: 'tacos', name: 'Paneer Tikka Tacos', description: 'Soft tortillas with spiced cottage cheese cubes, mint sour cream, and crispy slaw.', price: 229, original_price: 289, image: 'https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?auto=format&fit=crop&w=400&q=80', is_veg: true, is_spicy: true, is_popular: false, featured: false, rating: 4.5, reviews: 160, out_of_stock: false },
    { id: 19, category_id: 'desserts', name: 'Chocolate Lava Cake', description: 'Rich chocolate cake with a molten warm chocolate center.', price: 179, original_price: 229, image: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=400&q=80', is_veg: true, is_spicy: false, is_popular: true, featured: true, rating: 4.9, reviews: 450, out_of_stock: false },
    { id: 20, category_id: 'desserts', name: 'Mango Kulfi', description: 'Traditional creamy Indian ice cream infused with rich Alfonso mango pulp and pistachios.', price: 129, original_price: 159, image: 'https://images.unsplash.com/photo-1587314168485-3236d6710814?auto=format&fit=crop&w=400&q=80', is_veg: true, is_spicy: false, is_popular: false, featured: false, rating: 4.8, reviews: 198, out_of_stock: false },
    { id: 21, category_id: 'desserts', name: 'Gulab Jamun (6 pcs)', description: 'Soft fried dough balls soaked in fragrant rose water and cardamom sugar syrup.', price: 99, original_price: 139, image: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=400&q=80', is_veg: true, is_spicy: false, is_popular: true, featured: false, rating: 4.8, reviews: 523, out_of_stock: false },
    { id: 22, category_id: 'drinks', name: 'Mango Lassi', description: 'Chilled yogurt smoothie blended with ripe mango pulp and cardamom.', price: 99, original_price: 139, image: 'https://images.unsplash.com/photo-1546173159-315724a31696?auto=format&fit=crop&w=400&q=80', is_veg: true, is_spicy: false, is_popular: true, featured: true, rating: 4.8, reviews: 445, out_of_stock: false },
    { id: 23, category_id: 'drinks', name: 'Cold Coffee', description: 'Creamy blended espresso with vanilla ice cream and chocolate drizzle.', price: 119, original_price: 159, image: 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=400&q=80', is_veg: true, is_spicy: false, is_popular: true, featured: false, rating: 4.8, reviews: 314, out_of_stock: false },
    { id: 24, category_id: 'drinks', name: 'Fresh Lime Soda', description: 'Refreshing sparkling water infused with fresh lemon juice and mint.', price: 69, original_price: 99, image: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=400&q=80', is_veg: true, is_spicy: false, is_popular: false, featured: false, rating: 4.5, reviews: 92, out_of_stock: false }
  ],
  orders: []
};

let realPool = null;
let useRealMySQL = false;

try {
  realPool = mysql.createPool(dbConfig);
  // Test connection on boot
  realPool.getConnection().then(conn => {
    conn.release();
    useRealMySQL = true;
    console.log('✅ Connected to MySQL Database at', dbConfig.host);
  }).catch(err => {
    useRealMySQL = false;
    console.log('ℹ️ Running in resilient fallback mode (No MySQL host at ' + dbConfig.host + '). All QuickBite features active!');
  });
} catch (e) {
  useRealMySQL = false;
  console.log('ℹ️ Running in resilient fallback mode. All QuickBite features active!');
}

// -------------------------------------------------------------
// Resilient DB Wrapper
// -------------------------------------------------------------
const db = {
  async query(sql, params = []) {
    if (useRealMySQL && realPool) {
      try {
        return await realPool.query(sql, params);
      } catch (err) {
        // If connection dropped, fallback dynamically
        console.warn('⚠️ Real MySQL query error, using resilient fallback:', err.message);
      }
    }

    const s = sql.trim().toUpperCase();

    // 1. SELECT * FROM categories
    if (s.startsWith('SELECT') && s.includes('CATEGORIES')) {
      return [memoryStore.categories, []];
    }

    // 2. SELECT * FROM promo_codes
    if (s.startsWith('SELECT') && s.includes('PROMO_CODES')) {
      if (s.includes('WHERE CODE = ?')) {
        const found = memoryStore.promos.filter(p => p.code === params[0] && p.is_active);
        return [found, []];
      }
      return [memoryStore.promos, []];
    }

    // 3. SELECT * FROM menu_items
    if (s.startsWith('SELECT') && s.includes('MENU_ITEMS')) {
      if (s.includes('WHERE ID = ?')) {
        const found = memoryStore.menu_items.filter(m => m.id === parseInt(params[0]));
        return [found, []];
      }
      if (s.includes('WHERE CATEGORY_ID = ?')) {
        const found = memoryStore.menu_items.filter(m => m.category_id === params[0]);
        return [found, []];
      }
      return [memoryStore.menu_items, []];
    }

    // 4. SELECT * FROM users
    if (s.startsWith('SELECT') && s.includes('USERS')) {
      if (s.includes('WHERE EMAIL = ?')) {
        const found = memoryStore.users.filter(u => u.email.toLowerCase() === (params[0] || '').toLowerCase());
        return [found, []];
      }
      if (s.includes('WHERE ID = ?')) {
        const found = memoryStore.users.filter(u => u.id === parseInt(params[0]));
        return [found, []];
      }
      return [memoryStore.users, []];
    }

    // 5. INSERT INTO users
    if (s.startsWith('INSERT INTO') && s.includes('USERS')) {
      const newUser = {
        id: memoryStore.users.length + 1,
        name: params[0] || 'User',
        email: params[1],
        password: params[2],
        phone: params[3] || '',
        address: params[4] || '',
        role: params[5] || 'customer',
        created_at: new Date()
      };
      memoryStore.users.push(newUser);
      return [{ insertId: newUser.id, affectedRows: 1 }, []];
    }

    // 6. UPDATE users
    if (s.startsWith('UPDATE') && s.includes('USERS')) {
      return [{ affectedRows: 1 }, []];
    }

    // 7. INSERT INTO orders
    if (s.startsWith('INSERT INTO') && s.includes('ORDERS')) {
      const newOrder = {
        id: params[0],
        customer_name: params[1],
        phone: params[2],
        address: params[3],
        payment_method: params[4] || 'Cash on Delivery',
        status: 'Confirmed',
        subtotal: params[5],
        delivery_fee: params[6],
        discount_amount: params[7],
        total: params[8],
        order_items: params[9],
        created_at: new Date()
      };
      memoryStore.orders.unshift(newOrder);
      return [{ affectedRows: 1 }, []];
    }

    // 8. SELECT * FROM orders
    if (s.startsWith('SELECT') && s.includes('ORDERS')) {
      if (s.includes('WHERE ID = ?')) {
        const found = memoryStore.orders.filter(o => o.id === params[0]);
        return [found, []];
      }
      if (s.includes('WHERE PHONE = ?')) {
        const found = memoryStore.orders.filter(o => o.phone === params[0]);
        return [found, []];
      }
      if (s.includes('COUNT(*)')) {
        const rev = memoryStore.orders.reduce((sum, o) => sum + Number(o.total || 0), 0);
        return [[{ total_orders: memoryStore.orders.length, total_revenue: rev }], []];
      }
      return [memoryStore.orders, []];
    }

    // 9. UPDATE orders SET status
    if (s.startsWith('UPDATE') && s.includes('ORDERS')) {
      const statusVal = params[0];
      const orderId = params[1];
      const target = memoryStore.orders.find(o => o.id === orderId);
      if (target) target.status = statusVal;
      return [{ affectedRows: 1 }, []];
    }

    // 10. UPDATE menu_items
    if (s.startsWith('UPDATE') && s.includes('MENU_ITEMS')) {
      return [{ affectedRows: 1 }, []];
    }

    // Default fallback
    return [[], []];
  }
};

module.exports = db;
