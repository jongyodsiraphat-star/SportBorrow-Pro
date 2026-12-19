import { useState } from 'react';
import { Check, X, RotateCcw, Download, Image as ImageIcon } from 'lucide-react';
import type { BorrowRecord, RecordStatus } from '../types';

interface Props {
  records: BorrowRecord[];
  onApprove: (r: BorrowRecord) => void;
  onReject: (r: BorrowRecord) => void;
  onReturn: (r: BorrowRecord) => void;
  onExport: () => void;
}

const STATUS: Record<RecordStatus, { label: string; cls: string }> = {
  PENDING: { label: 'รออนุมัติ', cls: 'bg-amber-100 text-amber-800' },
  APPROVED: { label: 'กำลังยืม', cls: 'bg-orange-100 text-orange-700' },
  RETURN_PENDING: { label: 'รอตรวจคืน', cls: 'bg-sky-100 text-sky-800' },
  REJECTED: { label: 'ปฏิเสธ', cls: 'bg-rose-100 text-rose-700' },
  RETURNED: { label: 'คืนแล้ว', cls: 'bg-emerald-100 text-emerald-700' }
};

const FILTERS: { id: 'ALL' | RecordStatus; label: string }[] = [
  { id: 'ALL', label: 'ทั้งหมด' },
  { id: 'PENDING', label: 'รออนุมัติ' },
  { id: 'APPROVED', label: 'กำลังยืม' },
  { id: 'RETURN_PENDING', label: 'รอตรวจคืน' },
  { id: 'RETURNED', label: 'คืนแล้ว' },
  { id: 'REJECTED', label: 'ปฏิเสธ' }
];

export default function HistoryView({ records, onApprove, onReject, onReturn, onExport }: Props) {
  const [filter, setFilter] = useState<'ALL' | RecordStatus>('ALL');
  const [photoRecord, setPhotoRecord] = useState<BorrowRecord | null>(null);
  const today = new Date().toISOString().split('T')[0];
  const list = records.filter(r => filter === 'ALL' || r.status === filter);

  return (
    <div className="space-y-4">
      <div className="bg-white p-4 rounded-2xl border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex gap-1.5 overflow-x-auto scrollbar-none">
          {FILTERS.map(f => {
            const count = f.id === 'ALL' ? records.length : records.filter(r => r.status === f.id).length;
            return (
              <button key={f.id} onClick={() => setFilter(f.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${filter === f.id ? 'bg-brand-blue text-white' : 'bg-slate-50 text-slate-600 border border-slate-200'}`}>
                {f.label} ({count})
              </button>
            );
          })}
        </div>
        <button onClick={onExport} className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center space-x-1.5">
          <Download className="w-3.5 h-3.5" /><span>ส่งออก CSV</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
              <tr>
                <th className="py-3 px-4">รหัส</th>
                <th className="py-3 px-4">อุปกรณ์</th>
                <th className="py-3 px-4">ผู้ยืม</th>
                <th className="py-3 px-4">วันที่ยืม</th>
                <th className="py-3 px-4">กำหนดคืน</th>
                <th className="py-3 px-4 text-center">สถานะ</th>
                <th className="py-3 px-4 text-center">ดำเนินการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.length === 0 && (
                <tr><td colSpan={7} className="py-10 text-center text-slate-400">ไม่มีรายการ</td></tr>
              )}
              {list.map(r => {
                const overdue = (r.status === 'APPROVED' || r.status === 'RETURN_PENDING') && r.returnDate < today;
                const hasPhotos = Boolean(r.itemPhoto || r.borrowerPhoto || r.returnPhoto);
                return (
                  <tr key={r.recordId} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-[11px]">{r.recordId}</td>
                    <td className="py-3 px-4 font-semibold">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span>{r.itemName}</span>
                        <span className="text-slate-400 font-normal">x{r.quantity}</span>
                        {(r.isCustomItem || r.itemId === 'CUSTOM') && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                            นอกรายการ
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {r.borrowerName}
                      <div className="text-[11px] text-slate-400">{r.borrowerId} · {r.borrowerPhone}</div>
                    </td>
                    <td className="py-3 px-4">{r.borrowDate}</td>
                    <td className={`py-3 px-4 ${overdue ? 'text-rose-600 font-bold' : ''}`}>
                      {r.returnDate}{overdue && <div className="text-[11px]">เกินกำหนด</div>}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${STATUS[r.status].cls}`}>{STATUS[r.status].label}</span>
                      {r.rejectReason && <div className="text-[11px] text-slate-400 mt-1">{r.rejectReason}</div>}
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap space-x-1">
                      {hasPhotos && (
                        <button
                          onClick={() => setPhotoRecord(r)}
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold inline-flex items-center"
                        >
                          <ImageIcon className="w-3 h-3 mr-1" />ดูรูปหลักฐาน
                        </button>
                      )}
                      {r.status === 'PENDING' && (
                        <>
                          <button onClick={() => onApprove(r)} className="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-xs font-semibold inline-flex items-center"><Check className="w-3 h-3 mr-1" />อนุมัติ</button>
                          <button onClick={() => onReject(r)} className="px-2.5 py-1 bg-rose-100 text-rose-600 rounded-lg text-xs font-semibold inline-flex items-center"><X className="w-3 h-3 mr-1" />ปฏิเสธ</button>
                        </>
                      )}
                      {(r.status === 'APPROVED' || r.status === 'RETURN_PENDING') && (
                        <button onClick={() => onReturn(r)} className="px-3 py-1 bg-brand-orange text-white rounded-lg text-xs font-semibold inline-flex items-center"><RotateCcw className="w-3 h-3 mr-1" />รับคืน</button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {photoRecord && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setPhotoRecord(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-2"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-base font-bold text-slate-800">รูปหลักฐานการยืม / การคืน</h3>
            <p className="text-xs text-slate-500 mb-4">
              {photoRecord.itemName} (x{photoRecord.quantity}) · ผู้ยืม: {photoRecord.borrowerName} ({photoRecord.borrowerId})
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-slate-600">รูปของที่ยืม</div>
                {photoRecord.itemPhoto ? (
                  <img src={photoRecord.itemPhoto} alt="รูปของที่ยืม" className="w-full h-56 object-cover rounded-2xl border border-slate-200 bg-slate-50" />
                ) : (
                  <div className="h-56 rounded-2xl border border-dashed border-slate-200 flex items-center justify-center text-xs text-slate-400">ไม่มีรูป</div>
                )}
              </div>
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-slate-600">รูปหน้าผู้ยืม</div>
                {photoRecord.borrowerPhoto ? (
                  <img src={photoRecord.borrowerPhoto} alt="รูปหน้าผู้ยืม" className="w-full h-56 object-cover rounded-2xl border border-slate-200 bg-slate-50" />
                ) : (
                  <div className="h-56 rounded-2xl border border-dashed border-slate-200 flex items-center justify-center text-xs text-slate-400">ไม่มีรูป</div>
                )}
              </div>
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-slate-600">รูปอุปกรณ์ตอนคืน</div>
                {photoRecord.returnPhoto ? (
                  <img src={photoRecord.returnPhoto} alt="รูปอุปกรณ์ตอนคืน" className="w-full h-56 object-cover rounded-2xl border border-emerald-200 bg-slate-50" />
                ) : (
                  <div className="h-56 rounded-2xl border border-dashed border-slate-200 flex items-center justify-center text-xs text-slate-400">ยังไม่มีรูปคืน</div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
