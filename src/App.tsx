import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { RotateCcw, ShieldCheck, X } from 'lucide-react';
import Header from './components/Header';
import StatsView from './components/StatsView';
import CatalogView from './components/CatalogView';
import BorrowModal from './components/BorrowModal';
import ReturnModal from './components/ReturnModal';
import HistoryView from './components/HistoryView';
import InventoryView from './components/InventoryView';
import Notifications from './components/Notifications';
import { api, getToken, setToken } from './utils/api';
import { playBeep } from './utils/audio';
import type { BorrowForm, BorrowRecord, Equipment, Tab, ToastItem } from './types';

export default function App() {
  const [tab, setTab] = useState<Tab>('catalog');
  const [isAdmin, setIsAdmin] = useState(!!getToken());
  const [connected, setConnected] = useState(false);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [records, setRecords] = useState<BorrowRecord[]>([]);
  const [activeRecords, setActiveRecords] = useState<BorrowRecord[]>([]);
  const [borrowItem, setBorrowItem] = useState<Equipment | null>(null);
  const [customBorrowOpen, setCustomBorrowOpen] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  const [passOpen, setPassOpen] = useState(false);
  const [pass, setPass] = useState('');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const adminRef = useRef(isAdmin);
  adminRef.current = isAdmin;

  const toast = useCallback((message: string, type: ToastItem['type'] = 'success') => {
    const id = Date.now() + Math.random();
    setToasts(t => [...t, { id, message, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4000);
  }, []);

  const logout = useCallback(() => {
    setToken(''); setIsAdmin(false); setRecords([]); setTab('catalog');
  }, []);

  const load = useCallback(async () => {
    try {
      const [eqList, activeList] = await Promise.all([
        api.getEquipment(),
        api.getActiveRecords().catch(() => []),
      ]);
      setEquipment(eqList);
      setActiveRecords(activeList);
      if (adminRef.current) setRecords(await api.getRecords());
    } catch (err: any) {
      if (adminRef.current && /Admin/.test(err.message)) { logout(); toast('เซสชัน Admin หมดอายุ กรุณาเข้าสู่ระบบใหม่', 'error'); }
    }
  }, [logout, toast]);

  // เชื่อม Socket.IO กับหลังบ้านแบบ Real-time
  useEffect(() => {
    load();
    const socket = io();
    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('data_changed', load);
    socket.on('admin_new_request', (r: BorrowRecord) => {
      if (adminRef.current) {
        playBeep();
        toast(`🔔 มีคำขอยืมใหม่: ${r.itemName} (${r.borrowerName})`, 'info');
      }
    });
    socket.on('admin_return_request', (r: BorrowRecord) => {
      if (adminRef.current) {
        playBeep();
        toast(`📸 มีคำขอคืนอุปกรณ์ใหม่: ${r.itemName} (${r.borrowerName})`, 'info');
        setTab('requests');
      }
    });
    return () => { socket.disconnect(); };
  }, [load, toast]);

  useEffect(() => { if (isAdmin) load(); }, [isAdmin, load]);

  const toggleAdmin = () => {
    if (isAdmin) { logout(); toast('ออกจากโหมด Admin แล้ว', 'info'); }
    else setPassOpen(true);
  };

  const verify = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const { token } = await api.login(pass);
      setToken(token); setIsAdmin(true); setPassOpen(false); setPass('');
      toast('เข้าสู่โหมด Admin เรียบร้อย');
    } catch (err: any) { toast(err.message, 'error'); }
  };

  const run = async (fn: () => Promise<unknown>, okMsg: string) => {
    try { await fn(); toast(okMsg); await load(); }
    catch (err: any) { toast(err.message, 'error'); throw err; }
  };

  const submitBorrow = async (form: BorrowForm) => {
    await run(() => api.submitBorrow(form), 'ส่งคำขอยืมเข้าหลังบ้านเรียบร้อยแล้ว');
    setBorrowItem(null);
    setCustomBorrowOpen(false);
  };

  const submitReturn = async (recordId: string, returnPhoto: string) => {
    await run(() => api.requestReturn(recordId, returnPhoto), 'ส่งคำขอคืนพร้อมรูปเรียบร้อย รอ Admin ตรวจสอบ');
  };

  const reject = (r: BorrowRecord) => {
    const reason = window.prompt(`เหตุผลที่ปฏิเสธคำขอ ${r.itemName} (ไม่บังคับ)`, '');
    if (reason === null) return;
    run(() => api.reject(r.recordId, reason), 'ปฏิเสธคำขอแล้ว').catch(() => {});
  };

  const pendingCount = records.filter(r => r.status === 'PENDING' || r.status === 'RETURN_PENDING').length;

  return (
    <div className="min-h-screen flex flex-col bg-brand-bg text-slate-800 pb-20 md:pb-0">
      <Header tab={tab} setTab={setTab} isAdmin={isAdmin} onToggleAdmin={toggleAdmin} pendingCount={pendingCount} connected={connected} />

      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {isAdmin ? (
          <StatsView equipment={equipment} records={records} />
        ) : (
          <section className="bg-gradient-to-r from-brand-blue to-blue-900 text-white p-5 sm:p-6 rounded-3xl mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg sm:text-xl font-bold">ยืมอุปกรณ์กีฬาออนไลน์ (SportBorrow Pro)</h2>
              <p className="text-xs sm:text-sm text-blue-200 mt-1">ส่งคำขอยืมอุปกรณ์แบบ Real-time เข้าสู่ระบบหลังบ้าน</p>
            </div>
            <div className="flex items-center flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setReturnOpen(true)}
                className="flex items-center space-x-1.5 bg-amber-400 hover:bg-amber-300 text-slate-950 px-3.5 py-1.5 rounded-2xl text-xs font-bold shadow-sm transition"
              >
                <RotateCcw className="w-4 h-4" /><span>แจ้งคืนอุปกรณ์</span>
              </button>
              <div className="flex items-center space-x-2 bg-white/10 px-3.5 py-1.5 rounded-2xl text-xs font-medium">
                <ShieldCheck className="w-4 h-4 text-amber-400" /><span>สิทธิ์ผู้ใช้งานทั่วไป</span>
              </div>
            </div>
          </section>
        )}

        {tab === 'catalog' && (
          <CatalogView
            equipment={equipment}
            onBorrow={setBorrowItem}
            onBorrowCustom={() => setCustomBorrowOpen(true)}
          />
        )}
        {tab === 'requests' && isAdmin && (
          <HistoryView
            records={records}
            onApprove={r => run(() => api.approve(r.recordId), `อนุมัติคำขอ ${r.itemName} แล้ว`).catch(() => {})}
            onReject={reject}
            onReturn={r => run(() => api.returnItem(r.recordId), `รับคืน ${r.itemName} เข้าคลังแล้ว`).catch(() => {})}
            onExport={() => api.downloadCsv().catch(e => toast(e.message, 'error'))}
          />
        )}
        {tab === 'inventory' && isAdmin && (
          <InventoryView
            equipment={equipment}
            onSave={(id, data) => run(() => (id ? api.updateEquipment(id, data) : api.createEquipment(data)), 'บันทึกอุปกรณ์เรียบร้อย')}
            onDelete={item => {
              if (window.confirm(`ลบอุปกรณ์ "${item.name}" ใช่หรือไม่?`))
                run(() => api.deleteEquipment(item.id), 'ลบอุปกรณ์แล้ว').catch(() => {});
            }}
          />
        )}
      </main>

      <BorrowModal
        key={`${customBorrowOpen ? 'custom' : borrowItem?.id ?? 'closed'}`}
        item={borrowItem}
        isCustomMode={customBorrowOpen}
        onClose={() => { setBorrowItem(null); setCustomBorrowOpen(false); }}
        onSubmit={submitBorrow}
      />

      <ReturnModal
        isOpen={returnOpen}
        records={isAdmin ? records.filter(r => r.status === 'APPROVED') : activeRecords}
        onClose={() => setReturnOpen(false)}
        onSubmit={submitReturn}
      />

      {passOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl text-center relative">
            <button onClick={() => { setPassOpen(false); setPass(''); }} className="absolute top-4 right-4 text-slate-400 p-2"><X className="w-5 h-5" /></button>
            <h3 className="text-base font-bold mb-1">เข้าสู่ระบบ Admin</h3>
            <p className="text-xs text-slate-400 mb-4">รหัสผ่านทดสอบ: <span className="font-mono text-slate-600">admin123</span></p>
            <form onSubmit={verify} className="space-y-3">
              <input autoFocus type="password" required value={pass} onChange={e => setPass(e.target.value)} placeholder="กรอกรหัสผ่าน..."
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-center focus:outline-none focus:ring-2 focus:ring-amber-400" />
              <button className="w-full py-2 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl text-sm shadow-md">ยืนยัน</button>
            </form>
          </div>
        </div>
      )}

      <Notifications toasts={toasts} onDismiss={id => setToasts(t => t.filter(x => x.id !== id))} />
    </div>
  );
}
