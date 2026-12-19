import { ChangeEvent, FormEvent, useMemo, useState } from 'react';
import { Camera, RotateCcw, X } from 'lucide-react';
import type { BorrowRecord } from '../types';

interface Props {
  isOpen: boolean;
  records: BorrowRecord[];
  onClose: () => void;
  onSubmit: (recordId: string, returnPhoto: string) => Promise<void>;
}

const compressImage = (file: File, maxWidth = 800, quality = 0.7): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(maxWidth / img.width, 1);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas not supported'));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('โหลดรูปภาพไม่สำเร็จ'));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('อ่านไฟล์รูปไม่สำเร็จ'));
    reader.readAsDataURL(file);
  });

export default function ReturnModal({ isOpen, records, onClose, onSubmit }: Props) {
  const activeRecords = useMemo(
    () => records.filter(r => r.status === 'APPROVED'),
    [records]
  );

  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [returnPhoto, setReturnPhoto] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!isOpen) return null;

  const filtered = activeRecords.filter(r => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      r.recordId.toLowerCase().includes(q) ||
      r.itemName.toLowerCase().includes(q) ||
      r.borrowerName.toLowerCase().includes(q) ||
      r.borrowerId.toLowerCase().includes(q)
    );
  });

  const currentId = selectedId || filtered[0]?.recordId || '';

  const handlePhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      setReturnPhoto(await compressImage(file));
    } catch {
      setError('บีบอัดรูปไม่สำเร็จ ลองถ่ายใหม่อีกครั้งครับ');
    }
  };

  const handleClose = () => {
    setQuery('');
    setSelectedId('');
    setReturnPhoto('');
    setError('');
    onClose();
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentId) {
      setError('ไม่พบรายการที่กำลังยืม');
      return;
    }
    if (!returnPhoto) {
      setError('กรุณาถ่ายรูปอุปกรณ์ตอนคืนก่อนส่งครับ');
      return;
    }

    setError('');
    setBusy(true);
    try {
      await onSubmit(currentId, returnPhoto);
      handleClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ส่งคำขอคืนไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
        <button
          type="button"
          onClick={handleClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-2"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-base font-bold text-slate-800 flex items-center gap-2">
          <RotateCcw className="w-4 h-4 text-brand-blue" />
          แจ้งคืนอุปกรณ์ (แนบรูป)
        </h3>
        <p className="text-xs text-slate-500 mb-4">
          ถ่ายรูปอุปกรณ์ที่นำมาคืน ระบบจะส่งแจ้งเตือนไปให้ Admin ตรวจสอบและรับคืนเข้าคลัง
        </p>

        <form onSubmit={submit} className="space-y-3">
          <label className="block text-xs font-semibold text-slate-600">
            ค้นหารายการ (รหัส / ชื่อ / รหัสนักศึกษา)
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="เช่น 65010203 หรือ แบดมินตัน"
              className="mt-1 w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-normal focus:outline-none focus:ring-2 focus:ring-brand-lightBlue/50"
            />
          </label>

          <label className="block text-xs font-semibold text-slate-600">
            เลือกรายการที่กำลังยืม *
            <select
              required
              value={currentId}
              onChange={e => setSelectedId(e.target.value)}
              className="mt-1 w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-normal focus:outline-none focus:ring-2 focus:ring-brand-lightBlue/50"
            >
              {filtered.length === 0 ? (
                <option value="">ไม่มีรายการที่กำลังยืม</option>
              ) : (
                filtered.map(r => (
                  <option key={r.recordId} value={r.recordId}>
                    {r.itemName} (x{r.quantity}) — {r.borrowerName} [{r.recordId}]
                  </option>
                ))
              )}
            </select>
          </label>

          <label className="block text-xs font-semibold text-slate-600">
            <span className="flex items-center gap-1">
              <Camera className="w-3.5 h-3.5" /> รูปอุปกรณ์ตอนคืน *
            </span>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handlePhoto}
              className="mt-1 block w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-100 file:text-slate-700"
            />
            {returnPhoto && (
              <img
                src={returnPhoto}
                alt="รูปอุปกรณ์ตอนคืน"
                className="mt-2 h-48 w-full rounded-2xl object-cover border border-slate-200"
              />
            )}
          </label>

          {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}

          <div className="pt-2 flex space-x-2.5">
            <button
              type="button"
              onClick={handleClose}
              className="w-1/2 py-2 border border-slate-200 text-slate-600 rounded-xl text-sm"
            >
              ยกเลิก
            </button>
            <button
              disabled={busy || !currentId}
              className="w-1/2 py-2 bg-brand-blue hover:opacity-95 disabled:opacity-60 text-white rounded-xl text-sm font-medium shadow-sm"
            >
              {busy ? 'กำลังส่ง...' : 'ส่งคำขอคืน'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}