import { Boxes, Hourglass, ClipboardList, AlertTriangle, CheckCircle } from 'lucide-react';
import type { BorrowRecord, Equipment } from '../types';

interface Props {
  equipment: Equipment[];
  records: BorrowRecord[];
}

// การ์ดสรุปตัวเลขสำหรับ Admin
export default function StatsView({ equipment, records }: Props) {
  const today = new Date().toISOString().split('T')[0];
  const active = records.filter(r => r.status === 'APPROVED');
  const cards = [
    { label: 'อุปกรณ์ทั้งหมด', value: equipment.length, color: 'text-slate-800', bg: 'bg-blue-50 text-brand-lightBlue', icon: Boxes },
    { label: 'คำขอรออนุมัติ', value: records.filter(r => r.status === 'PENDING').length, color: 'text-amber-500', bg: 'bg-amber-50 text-amber-500', icon: Hourglass },
    { label: 'กำลังยืมอยู่', value: active.length, color: 'text-brand-orange', bg: 'bg-orange-50 text-brand-orange', icon: ClipboardList },
    { label: 'เกินกำหนดคืน', value: active.filter(r => r.returnDate < today).length, color: 'text-rose-600', bg: 'bg-rose-50 text-rose-500', icon: AlertTriangle },
    { label: 'คืนสำเร็จแล้ว', value: records.filter(r => r.status === 'RETURNED').length, color: 'text-emerald-600', bg: 'bg-emerald-50 text-emerald-500', icon: CheckCircle }
  ];

  return (
    <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 mb-6">
      {cards.map((c, i) => (
        <div key={c.label} className={`bg-white p-4 rounded-2xl border border-slate-100 flex items-center justify-between ${i === 4 ? 'col-span-2 sm:col-span-1' : ''}`}>
          <div>
            <p className="text-[11px] font-semibold text-slate-400 tracking-wider">{c.label}</p>
            <h3 className={`text-2xl font-bold mt-0.5 ${c.color}`}>{c.value}</h3>
          </div>
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${c.bg}`}>
            <c.icon className="w-5 h-5" />
          </div>
        </div>
      ))}
    </section>
  );
}
