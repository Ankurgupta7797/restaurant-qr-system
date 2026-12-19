const express = require('express');
const http = require('http');
const path = require('path');
const Database = require('better-sqlite3');
const QRCode = require('qrcode');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const db = new Database(path.join(__dirname, 'dineflow.sqlite'));
const PORT = process.env.PORT || 3000;
app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

db.exec(`
 CREATE TABLE IF NOT EXISTS tables (id INTEGER PRIMARY KEY, name TEXT NOT NULL, token TEXT UNIQUE NOT NULL, active INTEGER DEFAULT 1);
 CREATE TABLE IF NOT EXISTS categories (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE NOT NULL);
 CREATE TABLE IF NOT EXISTS menu_items (id INTEGER PRIMARY KEY AUTOINCREMENT, category_id INTEGER, name TEXT NOT NULL, description TEXT DEFAULT '', price REAL NOT NULL, image TEXT DEFAULT '', type TEXT DEFAULT 'veg', available INTEGER DEFAULT 1, FOREIGN KEY(category_id) REFERENCES categories(id));
 CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY AUTOINCREMENT, table_id INTEGER NOT NULL, status TEXT DEFAULT 'new', notes TEXT DEFAULT '', created_at TEXT DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(table_id) REFERENCES tables(id));
 CREATE TABLE IF NOT EXISTS order_items (id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER NOT NULL, item_id INTEGER, name TEXT NOT NULL, price REAL NOT NULL, quantity INTEGER NOT NULL, note TEXT DEFAULT '', FOREIGN KEY(order_id) REFERENCES orders(id));
 `);
const count = db.prepare('SELECT COUNT(*) n FROM tables').get().n;
if (!count) { const ins = db.prepare('INSERT INTO tables(id,name,token) VALUES(?,?,?)'); for (let i = 1; i <= 20; i++) ins.run(i, `Table ${String(i).padStart(2, '0')}`, `table-${String(i).padStart(2, '0')}-${Math.random().toString(36).slice(2, 9)}`); }
if (!db.prepare('SELECT COUNT(*) n FROM categories').get().n) {
    const cats = ['Starters', 'Main Course', 'Breads', 'Rice & Biryani', 'Beverages', 'Desserts'];
    const add = db.prepare('INSERT INTO categories(name) VALUES(?)'); cats.forEach(x => add.run(x));
    const samples = [
        ['Paneer Tikka', 'Smoky grilled paneer with peppers', 249, 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=900', 'veg', 'Starters'],
        ['Veg Spring Rolls', 'Crispy rolls with seasoned vegetables', 169, 'https://images.unsplash.com/photo-1544025162-d76694265947?w=900', 'veg', 'Starters'],
        ['Chicken Tikka', 'Chargrilled chicken in spiced yogurt', 299, 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=900', 'nonveg', 'Starters'],
        ['Paneer Butter Masala', 'Paneer in a rich tomato butter gravy', 289, 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=900', 'veg', 'Main Course'],
        ['Dal Makhani', 'Slow cooked black lentils with cream', 249, 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=900', 'veg', 'Main Course'],
        ['Butter Chicken', 'Classic creamy tomato chicken curry', 329, 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=900', 'nonveg', 'Main Course'],
        ['Butter Naan', 'Tandoor baked naan brushed with butter', 49, 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=900', 'veg', 'Breads'],
        ['Garlic Naan', 'Naan topped with garlic and coriander', 69, 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=900', 'veg', 'Breads'],
        ['Veg Biryani', 'Fragrant basmati rice with vegetables', 229, 'https://images.unsplash.com/photo-1563379091339-03246963d96c?w=900', 'veg', 'Rice & Biryani'],
        ['Chicken Biryani', 'Aromatic dum biryani with chicken', 279, 'https://images.unsplash.com/photo-1633945274405-b6c8069047b0?w=900', 'nonveg', 'Rice & Biryani'],
        ['Fresh Lime Soda', 'Fresh lime, soda and a hint of mint', 89, 'https://images.unsplash.com/photo-1513558161293-c_d3d6f6e5f1?w=900', 'veg', 'Beverages'],
        ['Cold Coffee', 'Chilled coffee blended with milk', 129, 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=900', 'veg', 'Beverages'],
        ['Gulab Jamun', 'Warm milk dumplings in sugar syrup', 99, 'https://images.unsplash.com/photo-1666190092159-3b3a3c6e4e6b?w=900', 'veg', 'Desserts'],
        ['Chocolate Brownie', 'Rich chocolate brownie', 149, 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=900', 'veg', 'Desserts']
    ];
    const addItem = db.prepare('INSERT INTO menu_items(category_id,name,description,price,image,type) VALUES((SELECT id FROM categories WHERE name=?),?,?,?,?,?)');
    samples.forEach(x => addItem.run(x[5], ...x.slice(0, 5)));
}
const allTables = () => db.prepare('SELECT id,name,token,active FROM tables ORDER BY id').all();
const menu = () => db.prepare('SELECT m.*,c.name category FROM menu_items m LEFT JOIN categories c ON c.id=m.category_id ORDER BY c.id,m.name').all();
const orderDetails = (id) => { const o = db.prepare(`SELECT o.*,t.name table_name FROM orders o JOIN tables t ON t.id=o.table_id WHERE o.id=?`).get(id); if (!o) return null; o.items = db.prepare('SELECT * FROM order_items WHERE order_id=?').all(id); return o; };
const broadcast = () => io.emit('refresh');

app.get('/api/health', (req, res) => res.json({ ok: true, service: 'DineFlow' }));
app.get('/api/menu', (req, res) => res.json({ categories: db.prepare('SELECT * FROM categories ORDER BY id').all(), items: menu().filter(x => x.available) }));
app.get('/api/tables', (req, res) => res.json(allTables()));
app.get('/api/tables/:token', (req, res) => { const t = db.prepare('SELECT id,name FROM tables WHERE token=? AND active=1').get(req.params.token); if (!t) return res.status(404).json({ error: 'Invalid or inactive table QR' }); res.json(t); });
app.get('/api/qr/:id', async (req, res) => { const t = db.prepare('SELECT * FROM tables WHERE id=?').get(req.params.id); if (!t) return res.status(404).end(); const base = `${req.protocol}://${req.get('host')}`; const url = `${base}/menu.html?table=${encodeURIComponent(t.token)}`; try { res.type('png').send(await QRCode.toBuffer(url, { width: 700, margin: 2, color: { dark: '#17231e', light: '#ffffff' } })); } catch (e) { res.status(500).json({ error: e.message }); } });
app.post('/api/orders', (req, res) => {
    const { tableToken, items, notes = '' } = req.body || {}; const t = db.prepare('SELECT * FROM tables WHERE token=? AND active=1').get(tableToken); if (!t) return res.status(400).json({ error: 'Table session is invalid' }); if (!Array.isArray(items) || !items.length) return res.status(400).json({ error: 'Add at least one item' });
    const valid = []; for (const row of items) { const item = db.prepare('SELECT * FROM menu_items WHERE id=? AND available=1').get(Number(row.id)); const qty = Math.max(1, Math.min(50, Number(row.quantity) || 1)); if (item) valid.push({ ...item, quantity: qty, note: String(row.note || '').slice(0, 250) }); } if (!valid.length) return res.status(400).json({ error: 'No available items in order' });
    const create = db.transaction(() => { const info = db.prepare('INSERT INTO orders(table_id,status,notes) VALUES(?,?,?)').run(t.id, 'new', String(notes).slice(0, 500)); const add = db.prepare('INSERT INTO order_items(order_id,item_id,name,price,quantity,note) VALUES(?,?,?,?,?,?)'); valid.forEach(x => add.run(info.lastInsertRowid, x.id, x.name, x.price, x.quantity, x.note)); return Number(info.lastInsertRowid); }); const id = create(); const order = orderDetails(id); io.emit('new-order', order); broadcast(); res.status(201).json({ success: true, orderId: id, message: 'Order sent to restaurant' });
});
app.get('/api/orders', (req, res) => { const status = req.query.status; let rows = db.prepare(`SELECT o.id,o.status,o.notes,o.created_at,t.name table_name FROM orders o JOIN tables t ON t.id=o.table_id ORDER BY o.id DESC LIMIT 150`).all(); if (status && status !== 'all') rows = rows.filter(x => x.status === status); res.json(rows.map(x => ({ ...x, items: db.prepare('SELECT * FROM order_items WHERE order_id=?').all(x.id) }))); });
app.patch('/api/orders/:id/status', (req, res) => { const allowed = ['accepted', 'preparing', 'ready', 'served', 'completed', 'rejected']; if (!allowed.includes(req.body.status)) return res.status(400).json({ error: 'Invalid status' }); const info = db.prepare('UPDATE orders SET status=? WHERE id=?').run(req.body.status, req.params.id); if (!info.changes) return res.status(404).json({ error: 'Order not found' }); const order = orderDetails(req.params.id); io.emit('order-updated', order); broadcast(); res.json({ success: true, order }); });
app.get('/api/stats', (req, res) => { const total = db.prepare('SELECT COUNT(*) n FROM orders').get().n; const active = db.prepare("SELECT COUNT(*) n FROM orders WHERE status NOT IN ('completed','rejected')").get().n; const today = db.prepare("SELECT COUNT(*) n FROM orders WHERE date(created_at)=date('now','localtime')").get().n; const tables = allTables(); const occupied = db.prepare("SELECT COUNT(DISTINCT table_id) n FROM orders WHERE status NOT IN ('completed','rejected')").get().n; res.json({ total, active, today, occupied, tableCount: tables.length }); });
app.post('/api/menu/items', (req, res) => { const { name, description, price, image, type, category } = req.body || {}; if (!name || !Number.isFinite(Number(price)) || Number(price) < 0) return res.status(400).json({ error: 'Name and valid price required' }); let cat = db.prepare('SELECT id FROM categories WHERE name=?').get(category || 'Main Course'); if (!cat) { const x = db.prepare('INSERT INTO categories(name) VALUES(?)').run(category || 'Main Course'); cat = { id: x.lastInsertRowid }; } const x = db.prepare('INSERT INTO menu_items(category_id,name,description,price,image,type) VALUES(?,?,?,?,?,?)').run(cat.id, name, description || '', Number(price), image || '', type || 'veg'); broadcast(); res.status(201).json({ success: true, id: x.lastInsertRowid }); });
app.patch('/api/menu/items/:id', (req, res) => { const item = db.prepare('SELECT * FROM menu_items WHERE id=?').get(req.params.id); if (!item) return res.status(404).json({ error: 'Item not found' }); const { name = item.name, description = item.description, price = item.price, image = item.image, type = item.type, available = item.available } = req.body; db.prepare('UPDATE menu_items SET name=?,description=?,price=?,image=?,type=?,available=? WHERE id=?').run(name, description, Number(price), image, type, available ? 1 : 0, item.id); broadcast(); res.json({ success: true }); });
app.delete('/api/menu/items/:id', (req, res) => { db.prepare('DELETE FROM menu_items WHERE id=?').run(req.params.id); broadcast(); res.json({ success: true }); });
app.get('/', (req, res) => res.redirect('/admin.html'));
server.listen(PORT, () => console.log(`DineFlow running at http://localhost:${PORT}`));
