import express from 'express';
import http from 'http';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import os from 'os';
import { fileURLToPath } from 'url';
import { Server as SocketIOServer } from 'socket.io';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// โหลดตัวแปรจากไฟล์ .env หากมี (รองรับทั้ง Node 20.6+ และ fallback อ่านไฟล์ตรงๆ)
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  if (typeof process.loadEnvFile === 'function') {
    process.loadEnvFile(envPath);
  } else {
    for (const rawLine of fs.readFileSync(envPath, 'utf-8').split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eqIdx = line.indexOf('=');
      if (eqIdx === -1) continue;
      const key = line.slice(0, eqIdx).trim();
      const val = line.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
      if (key && process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
  }
}

// DATA_DIR: โฟลเดอร์เก็บข้อมูล (ตอนฝากบนโฮสต์ให้ชี้ไปที่ดิสก์ถาวร เช่น /var/data)
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const PORT = Number(process.env.PORT) || 3000;

const LINE_CHANNEL_ACCESS_TOKEN = process.env.LINE_CHANNEL_ACCESS_TOKEN || '';
const LINE_USER_ID = process.env.LINE_USER_ID || '';

// หา IP ในวง LAN เพื่อให้มือถือเปิดได้
function getLanIPs(): string[] {
  const out: string[] = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const i of list || []) {
      if (i.family === 'IPv4' && !i.internal) out.push(i.address);
    }
  }
  return out;
}

// ---------- แจ้งเตือนผ่าน LINE Messaging API ----------
async function sendLineNotification(message: string): Promise<void> {
  if (!LINE_CHANNEL_ACCESS_TOKEN || !LINE_USER_ID) {
    console.warn('[LINE] ข้ามการส่งแจ้งเตือน: ยังไม่ได้ตั้งค่า LINE_CHANNEL_ACCESS_TOKEN หรือ LINE_USER_ID');
    return;
  }

  try {
    const res = await fetch('https://api.line.me/v2/bot/message/push', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${LINE_CHANNEL_ACCESS_TOKEN}`,
      },
      body: JSON.stringify({
        to: LINE_USER_ID,
        messages: [{ type: 'text', text: message }],
      }),
    });

    if (!res.ok) {
      const errBody = await res.text();
      console.error(`[LINE] ส่งข้อความไม่สำเร็จ (${res.status}):`, errBody);
    }
  } catch (err) {
    console.error('[LINE] เกิดข้อผิดพลาดในการเชื่อมต่อ LINE Messaging API:', err);
  }
}

// ---------- ฐานข้อมูล (ไฟล์ JSON) ----------
type RecordStatus = 'PENDING' | 'APPROVED' | 'RETURN_PENDING' | 'REJECTED' | 'RETURNED';
interface Equipment { id: string; name: string; category: string; totalQuantity: number; availableQuantity: number; image: string; location: string; }
interface BorrowRecord {
  recordId: string; itemId: string; itemName: string;
  isCustomItem?: boolean; itemPhoto?: string; borrowerPhoto?: string; returnPhoto?: string;
  borrowerName: string; borrowerId: string;
  borrowerPhone: string; quantity: number; borrowDate: string; returnDate: string;
  status: RecordStatus; createdAt: string; rejectReason?: string; returnRequestedAt?: string; returnedAt?: string;
}
interface DB { equipment: Equipment[]; records: BorrowRecord[]; }

const SEED: DB = {
  equipment: [
    { id: 'EQ-001', name: 'ลูกฟุตบอล Molten No.5', category: 'ฟุตบอล/ฟุตซอล', totalQuantity: 10, availableQuantity: 10, image: 'https://images.unsplash.com/photo-1614632537190-23e4146777db?w=600&q=80', location: 'ตู้ A1 - ชั้น 1' },
    { id: 'EQ-002', name: 'บาสเกตบอล Molten BG4500', category: 'บาสเกตบอล', totalQuantity: 8, availableQuantity: 8, image: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=600&q=80', location: 'ตู้ B2 - ชั้น 1' },
    { id: 'EQ-003', name: 'ไม้แบดมินตัน Yonex ASTROX', category: 'แบดมินตัน', totalQuantity: 12, availableQuantity: 12, image: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=600&q=80', location: 'ตู้ C1 - ชั้น 2' }
  ],
  records: []
};

function loadDB(): DB {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
  } catch {
    saveDB(SEED);
    return structuredClone(SEED);
  }
}
function saveDB(d: DB) {
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(d, null, 2), 'utf-8');
}
let db = loadDB();

// ---------- เซิร์ฟเวอร์ ----------
const app = express();
const server = http.createServer(app);
const io = new SocketIOServer(server, { cors: { origin: '*' }, transports: ['websocket', 'polling'] });
app.use(cors());
app.use(express.json({ limit: '15mb' }));

const tokens = new Set<string>();
const today = () => new Date().toISOString().split('T')[0];
const changed = () => io.emit('data_changed');

function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const t = req.header('x-admin-token');
  if (!t || !tokens.has(t)) return res.status(401).json({ message: 'ต้องเข้าสู่ระบบ Admin ก่อน' });
  next();
}

app.post('/api/admin/login', (req, res) => {
  if (req.body?.password !== ADMIN_PASSWORD) return res.status(401).json({ message: 'รหัสผ่านไม่ถูกต้อง' });
  const token = crypto.randomUUID();
  tokens.add(token);
  res.json({ data: { token } });
});

// อุปกรณ์
app.get('/healthz', (_req, res) => res.send('ok'));
app.get('/api/equipment', (_req, res) => res.json({ data: db.equipment }));

app.post('/api/equipment', requireAdmin, (req, res) => {
  const { name, category, totalQuantity, image, location } = req.body || {};
  const total = Number(totalQuantity);
  if (!name || !category || !Number.isFinite(total) || total < 0)
    return res.status(400).json({ message: 'กรุณากรอกชื่อ หมวดหมู่ และจำนวนให้ถูกต้อง' });
  const nums = db.equipment.map(e => Number(e.id.replace('EQ-', '')) || 0);
  const item: Equipment = {
    id: 'EQ-' + String(Math.max(0, ...nums) + 1).padStart(3, '0'),
    name: String(name).trim(), category: String(category).trim(),
    totalQuantity: total, availableQuantity: total,
    image: image || 'https://images.unsplash.com/photo-1517649763962-0c623266ddc0?w=600&q=80',
    location: location || 'ห้องพละ'
  };
  db.equipment.push(item);
  saveDB(db); changed();
  res.status(201).json({ data: item });
});

app.put('/api/equipment/:id', requireAdmin, (req, res) => {
  const item = db.equipment.find(e => e.id === req.params.id);
  if (!item) return res.status(404).json({ message: 'ไม่พบอุปกรณ์' });
  const b = req.body || {};
  if (b.name !== undefined) item.name = String(b.name).trim();
  if (b.category !== undefined) item.category = String(b.category).trim();
  if (b.image !== undefined && b.image) item.image = b.image;
  if (b.location !== undefined) item.location = b.location;
  if (b.totalQuantity !== undefined) {
    const newTotal = Number(b.totalQuantity);
    if (!Number.isFinite(newTotal) || newTotal < 0) return res.status(400).json({ message: 'จำนวนไม่ถูกต้อง' });
    const borrowed = item.totalQuantity - item.availableQuantity;
    if (newTotal < borrowed) return res.status(400).json({ message: `มีของถูกยืมอยู่ ${borrowed} ชิ้น ลดจำนวนต่ำกว่านี้ไม่ได้` });
    item.totalQuantity = newTotal;
    item.availableQuantity = newTotal - borrowed;
  }
  saveDB(db); changed();
  res.json({ data: item });
});

app.delete('/api/equipment/:id', requireAdmin, (req, res) => {
  const item = db.equipment.find(e => e.id === req.params.id);
  if (!item) return res.status(404).json({ message: 'ไม่พบอุปกรณ์' });
  if (item.availableQuantity < item.totalQuantity) return res.status(400).json({ message: 'ลบไม่ได้ เพราะมีของถูกยืมอยู่' });
  db.equipment = db.equipment.filter(e => e.id !== item.id);
  saveDB(db); changed();
  res.json({ data: null });
});

// คำขอยืม
app.get('/api/records', requireAdmin, (_req, res) => res.json({ data: db.records }));

// รายการที่กำลังยืมสำหรับผู้ใช้ทั่วไปใช้เลือกแจ้งคืน (ไม่เปิดเบอร์/รูปส่วนตัว)
app.get('/api/records/active', (_req, res) => {
  const active = db.records
    .filter(r => r.status === 'APPROVED')
    .map(r => ({
      recordId: r.recordId,
      itemId: r.itemId,
      itemName: r.itemName,
      isCustomItem: r.isCustomItem,
      borrowerName: r.borrowerName,
      borrowerId: r.borrowerId,
      quantity: r.quantity,
      borrowDate: r.borrowDate,
      returnDate: r.returnDate,
      status: r.status,
      createdAt: r.createdAt,
    }));
  res.json({ data: active });
});

app.post('/api/borrow', (req, res) => {
  const { itemId, itemName, isCustomItem, itemPhoto, borrowerPhoto, borrowerName, borrowerId, borrowerPhone, returnDate } = req.body || {};
  const quantity = Number(req.body?.quantity) || 1;
  const custom = Boolean(isCustomItem) || itemId === 'CUSTOM';

  if (!borrowerName?.trim() || !borrowerId?.trim() || !borrowerPhone?.trim() || !returnDate)
    return res.status(400).json({ message: 'กรุณากรอกข้อมูลให้ครบถ้วน' });
  if (!Number.isInteger(quantity) || quantity < 1) return res.status(400).json({ message: 'จำนวนไม่ถูกต้อง' });
  if (returnDate < today()) return res.status(400).json({ message: 'วันที่คืนต้องไม่ใช่วันที่ผ่านมาแล้ว' });

  let resolvedItemId = itemId;
  let resolvedItemName = '';

  if (custom) {
    resolvedItemId = 'CUSTOM';
    resolvedItemName = String(itemName || '').trim();
    if (!resolvedItemName) return res.status(400).json({ message: 'กรุณาระบุชื่อของที่ยืม' });
    if (!itemPhoto || !borrowerPhoto)
      return res.status(400).json({ message: 'การยืมของนอกรายการต้องถ่ายรูปของที่ยืมและรูปหน้าผู้ยืมให้ครบ' });
  } else {
    const item = db.equipment.find(e => e.id === itemId);
    if (!item) return res.status(404).json({ message: 'ไม่พบอุปกรณ์' });
    if (quantity > item.availableQuantity) return res.status(400).json({ message: `อุปกรณ์เหลือเพียง ${item.availableQuantity} ชิ้น` });
    resolvedItemId = item.id;
    resolvedItemName = item.name;
  }

  const record: BorrowRecord = {
    recordId: 'REC-' + Date.now(),
    itemId: resolvedItemId,
    itemName: resolvedItemName,
    ...(custom ? { isCustomItem: true, itemPhoto, borrowerPhoto } : {}),
    borrowerName: borrowerName.trim(), borrowerId: borrowerId.trim(), borrowerPhone: borrowerPhone.trim(),
    quantity, borrowDate: today(), returnDate, status: 'PENDING', createdAt: new Date().toISOString()
  };
  db.records.unshift(record);
  saveDB(db);
  io.emit('admin_new_request', record);
  changed();
  console.log(`[ขอยืมใหม่] ${record.itemName} x${quantity} โดย ${record.borrowerName}${custom ? ' (นอกรายการ)' : ''}`);

  void sendLineNotification(
    [
      custom ? '📥 มีคำขอยืมของนอกรายการใหม่ (SportBorrow Pro)' : '📥 มีคำขอยืมอุปกรณ์ใหม่ (SportBorrow Pro)',
      `รหัสรายการ: ${record.recordId}`,
      `อุปกรณ์: ${record.itemName} (${record.quantity} ชิ้น)`,
      `ผู้ยืม: ${record.borrowerName} (${record.borrowerId})`,
      `เบอร์โทร: ${record.borrowerPhone}`,
      `กำหนดคืน: ${record.returnDate}`,
    ].join('\n')
  );

  res.status(201).json({ data: record });
});

function findRecord(req: express.Request, res: express.Response) {
  const r = db.records.find(x => x.recordId === req.params.id);
  if (!r) res.status(404).json({ message: 'ไม่พบรายการ' });
  return r;
}

// ผู้ใช้แจ้งคืนพร้อมแนบรูป -> รอ Admin ตรวจคืน
app.patch('/api/records/:id/request-return', (req, res) => {
  const r = findRecord(req, res); if (!r) return;
  const { returnPhoto } = req.body || {};
  if (!returnPhoto || typeof returnPhoto !== 'string')
    return res.status(400).json({ message: 'กรุณาแนบรูปอุปกรณ์ตอนคืน' });
  if (r.status !== 'APPROVED')
    return res.status(400).json({ message: 'รายการนี้ไม่ได้อยู่ในสถานะกำลังยืม' });

  r.status = 'RETURN_PENDING';
  r.returnPhoto = returnPhoto;
  r.returnRequestedAt = new Date().toISOString();
  saveDB(db);
  io.emit('admin_return_request', r);
  changed();

  void sendLineNotification(
    [
      '📸 มีคำขอคืนอุปกรณ์ใหม่ รอตรวจรูป (SportBorrow Pro)',
      `รหัสรายการ: ${r.recordId}`,
      `อุปกรณ์: ${r.itemName} (${r.quantity} ชิ้น)`,
      `ผู้คืน: ${r.borrowerName} (${r.borrowerId})`,
    ].join('\n')
  );

  res.json({ data: r });
});

app.patch('/api/records/:id/approve', requireAdmin, (req, res) => {
  const r = findRecord(req, res); if (!r) return;
  if (r.status !== 'PENDING') return res.status(400).json({ message: 'รายการนี้ถูกดำเนินการไปแล้ว' });
  if (!r.isCustomItem && r.itemId !== 'CUSTOM') {
    const item = db.equipment.find(e => e.id === r.itemId);
    if (!item || item.availableQuantity < r.quantity) return res.status(400).json({ message: 'สต็อกไม่พอสำหรับอนุมัติ' });
    item.availableQuantity -= r.quantity;
  }
  r.status = 'APPROVED';
  saveDB(db); changed();

  void sendLineNotification(
    [
      '✅ อนุมัติการยืมอุปกรณ์แล้ว',
      `รหัสรายการ: ${r.recordId}`,
      `อุปกรณ์: ${r.itemName} (${r.quantity} ชิ้น)`,
      `ผู้ยืม: ${r.borrowerName} (${r.borrowerId})`,
      `กำหนดคืน: ${r.returnDate}`,
    ].join('\n')
  );

  res.json({ data: r });
});

app.patch('/api/records/:id/reject', requireAdmin, (req, res) => {
  const r = findRecord(req, res); if (!r) return;
  if (r.status !== 'PENDING') return res.status(400).json({ message: 'รายการนี้ถูกดำเนินการไปแล้ว' });
  r.status = 'REJECTED';
  r.rejectReason = String(req.body?.reason || '').trim();
  saveDB(db); changed();

  void sendLineNotification(
    [
      '❌ ปฏิเสธคำขอยืมอุปกรณ์',
      `รหัสรายการ: ${r.recordId}`,
      `อุปกรณ์: ${r.itemName} (${r.quantity} ชิ้น)`,
      `ผู้ยืม: ${r.borrowerName} (${r.borrowerId})`,
      ...(r.rejectReason ? [`เหตุผล: ${r.rejectReason}`] : []),
    ].join('\n')
  );

  res.json({ data: r });
});

app.patch('/api/records/:id/return', requireAdmin, (req, res) => {
  const r = findRecord(req, res); if (!r) return;
  if (r.status !== 'APPROVED' && r.status !== 'RETURN_PENDING')
    return res.status(400).json({ message: 'รายการนี้ไม่ได้อยู่ในสถานะกำลังยืมหรือรอตรวจคืน' });
  if (!r.isCustomItem && r.itemId !== 'CUSTOM') {
    const item = db.equipment.find(e => e.id === r.itemId);
    if (item) item.availableQuantity = Math.min(item.totalQuantity, item.availableQuantity + r.quantity);
  }
  r.status = 'RETURNED';
  r.returnedAt = new Date().toISOString();
  saveDB(db); changed();

  void sendLineNotification(
    [
      '📦 คืนอุปกรณ์เรียบร้อยแล้ว',
      `รหัสรายการ: ${r.recordId}`,
      `อุปกรณ์: ${r.itemName} (${r.quantity} ชิ้น)`,
      `ผู้คืน: ${r.borrowerName} (${r.borrowerId})`,
    ].join('\n')
  );

  res.json({ data: r });
});

// ส่งออก CSV
app.get('/api/export/csv', requireAdmin, (_req, res) => {
  const label: Record<string, string> = {
    PENDING: 'รออนุมัติ',
    APPROVED: 'กำลังยืม',
    RETURN_PENDING: 'รอตรวจคืน',
    REJECTED: 'ปฏิเสธ',
    RETURNED: 'คืนแล้ว',
  };
  const q = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const head = ['รหัสรายการ', 'อุปกรณ์', 'ประเภท', 'จำนวน', 'ผู้ยืม', 'รหัส', 'เบอร์โทร', 'วันที่ยืม', 'กำหนดคืน', 'สถานะ', 'หมายเหตุ'];
  const rows = db.records.map(r => [r.recordId, r.itemName, r.isCustomItem ? 'นอกรายการ' : 'ในสต๊อก', r.quantity, r.borrowerName, r.borrowerId, r.borrowerPhone, r.borrowDate, r.returnDate, label[r.status], r.rejectReason || ''].map(q).join(','));
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="sportborrow_report.csv"');
  res.send('\uFEFF' + [head.map(q).join(','), ...rows].join('\r\n'));
});

// production: เสิร์ฟไฟล์ที่ build แล้ว
const dist = path.join(__dirname, 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

io.on('connection', s => console.log(`[Socket] เชื่อมต่อ: ${s.id}`));

server.listen(PORT, '0.0.0.0', () => {
  console.log('===========================================');
  console.log(`🚀 Backend รันที่ http://localhost:${PORT}`);
  const ips = getLanIPs();
  if (ips.length) {
    console.log('📱 เปิดจากมือถือ (ต้องต่อ Wi-Fi เดียวกับคอมพิวเตอร์):');
    ips.forEach(ip => console.log(`   http://${ip}:${PORT}`));
  }
  console.log(`   รหัส Admin: ${ADMIN_PASSWORD}`);
  console.log('===========================================');
});