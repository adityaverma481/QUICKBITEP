/**
 * QuickBite - Railway Cloud DB Sync Script
 * =========================================
 * STEP 1: Railway Dashboard > MySQL Service > Connect tab > Public Network
 * STEP 2: Fill in the credentials below
 * STEP 3: Run: node sync_railway.js
 */

const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

// ============================================================
// FILL IN YOUR RAILWAY CREDENTIALS HERE
// (Get from Railway Dashboard > MySQL > Connect > Public Network)
// ============================================================
const RAILWAY_CONFIG = {
  host: 'PASTE_MYSQL_PUBLIC_URL_HERE',       // e.g. maglev.proxy.rlwy.net
  port: 12345,                                // e.g. 22461 (change this!)
  user: 'root',
  password: 'PASTE_MYSQL_PASSWORD_HERE',      // from Railway Variables tab
  database: 'railway',
  ssl: { rejectUnauthorized: false }
};

async function syncRailwayDB() {
  console.log('\n🔄 Connecting to Railway Cloud MySQL Database...');
  
  let db;
  try {
    db = await mysql.createConnection(RAILWAY_CONFIG);
    console.log('✅ Connected to Railway Cloud DB!\n');
  } catch (err) {
    console.error('❌ Connection Failed:', err.message);
    console.log('\n📋 Please check your Railway credentials in this file.');
    process.exit(1);
  }

  // 1. Show all current users in Railway DB
  console.log('📋 Current users in Railway Cloud DB:');
  const [existing] = await db.query('SELECT id, name, email, role, created_at FROM users ORDER BY id');
  console.table(existing);

  // 2. Users to sync
  const usersToSync = [
    { name: 'Suraj',      email: 'suraj@example.com',   password: 'suraj@123', role: 'customer' },
    { name: 'Mohd Fahad', email: 'fahad@example.com',   password: 'fahad@123', role: 'customer' },
    { name: 'TestUser',   email: 'testuser@gmail.com',  password: 'test@123',  role: 'customer' },
  ];

  console.log('\n🔄 Syncing users to Railway Cloud DB...');
  for (const user of usersToSync) {
    const [rows] = await db.query('SELECT id FROM users WHERE email = ?', [user.email]);
    if (rows.length > 0) {
      console.log(`⚠️  Already exists: ${user.email} (ID: ${rows[0].id}) - Skipping`);
    } else {
      const hash = await bcrypt.hash(user.password, 10);
      const [result] = await db.query(
        'INSERT INTO users (name, email, password, phone, address, role) VALUES (?, ?, ?, ?, ?, ?)',
        [user.name, user.email, hash, '', '', user.role]
      );
      console.log(`✅ Added: ${user.name} (${user.email}) - ID: ${result.insertId}`);
    }
  }

  // 3. Final state
  console.log('\n📋 Final users in Railway Cloud DB:');
  const [final] = await db.query('SELECT id, name, email, role, created_at FROM users ORDER BY id');
  console.table(final);

  await db.end();
  console.log('\n✅ Railway Cloud DB sync complete!');
}

syncRailwayDB().catch(err => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});
