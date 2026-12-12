import { FormEvent, useState } from 'react';
import { X } from 'lucide-react';
import type { BorrowForm, Equipment } from '../types';

interface Props {
  item: Equipment | null;
  onClose: () => void;
  onSubmit: (form: BorrowForm) => Promise<void>;
}

const today = () => new Date().toISOString().split('T')[0];

// ฟอร์มส่งคำขอยืมอุปกรณ์ -> ส่งเข้าหลังบ้านผ่าน POST /api/borrow
export default function BorrowModal({ item, onClose, onSubmit }: Props) {
  const [name, setName] = useState('');
  const [sid, setSid] = useState('');
  const [phone, setPhone] = useState('');
  const [qty, setQty] = useState(1);
  const [returnDate, setReturnDate] = useState(today());
  const [busy, setBusy] = useState(false);

  if (!item) return null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onSubmit({ itemId: item.id, borrowerName: name, borrowerId: sid, borrowerPhone: phone, quantity: qty, returnDate });
      setName(''); setSid(''); setPhone(''); setQty(1); setReturnDate(today());
    } finally {
      setBusy(false);
    }
  };

  const input = 'w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-lightBlue/50';

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
        <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-2"><X className="w-5 h-5" /></button>
        <h3 className="text-base font-bold text-slate-800">ส่งคำขอยืมอุปกรณ์</h3>
        <p className="text-xs text-brand-lightBlue font-semibold mb-4">{item.name} (เหลือ {item.availableQuantity} ชิ้น)</p>

        <form onSubmit={submit} className="space-y-3">
          <label className="block text-xs font-semibold text-slate-600">ชื่อ - นามสกุล ผู้ขอยืม *
            <input required value={name} onChange={e => setName(e.target.value)} placeholder="เช่น สมชาย ใจดี" className={`${input} mt-1 font-normal`} />
          </label>
          <label className="block text-xs font-semibold text-slate-600">รหัสนักศึกษา / พนักงาน *
            <input required value={sid} onChange={e => setSid(e.target.value)} placeholder="เช่น 65010203" className={`${input} mt-1 font-normal`} />
          </label>
          <label className="block text-xs font-semibold text-slate-600">เบอร์โทรศัพท์ติดต่อ *
            <input required type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="เช่น 081-234-5678" className={`${input} mt-1 font-normal`} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-semibold text-slate-600">จำนวน (ชิ้น) *
              <input required type="number" min={1} max={item.availableQuantity} value={qty} onChange={e => setQty(Number(e.target.value))} className={`${input} mt-1 font-normal`} />
            </label>
            <label className="block text-xs font-semibold text-slate-600">กำหนดวันที่คืน *
              <input required type="date" min={today()} value={returnDate} onChange={e => setReturnDate(e.target.value)} className={`${input} mt-1 font-normal`} />
            </label>
          </div>
          <div className="pt-2 flex space-x-2.5">
            <button type="button" onClick={onClose} className="w-1/2 py-2 border border-slate-200 text-slate-600 rounded-xl text-sm">ยกเลิก</button>
            <button disabled={busy} className="w-1/2 py-2 bg-brand-orange hover:bg-brand-orangeHover disabled:opacity-60 text-white rounded-xl text-sm font-medium shadow-sm">
              {busy ? 'กำลังส่ง...' : 'ส่งคำขอยืม'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
