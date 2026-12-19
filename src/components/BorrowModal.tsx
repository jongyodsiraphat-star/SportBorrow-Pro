import { ChangeEvent, FormEvent, useState } from 'react';
import { Camera, X } from 'lucide-react';
import type { BorrowForm, Equipment } from '../types';

interface Props {
  item: Equipment | null;
  isCustomMode?: boolean;
  onClose: () => void;
  onSubmit: (form: BorrowForm) => Promise<void>;
}

const today = () => new Date().toISOString().split('T')[0];

// ย่อขนาดรูปจากกล้องด้วย <canvas> ให้เล็กลงพอดีกับ Firestore (ไม่เกิน ~800px, JPEG 0.7)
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

// ฟอร์มส่งคำขอยืมอุปกรณ์ (รองรับทั้งของในสต๊อก และของนอกรายการ + ถ่ายรูปหลักฐาน)
export default function BorrowModal({
  item,
  isCustomMode = false,
  onClose,
  onSubmit,
}: Props) {
  const [customItemName, setCustomItemName] = useState('');
  const [name, setName] = useState('');
  const [sid, setSid] = useState('');
  const [phone, setPhone] = useState('');
  const [qty, setQty] = useState(1);
  const [returnDate, setReturnDate] = useState(today());
  const [itemPhoto, setItemPhoto] = useState('');
  const [borrowerPhoto, setBorrowerPhoto] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [busy, setBusy] = useState(false);

  const isOpen = Boolean(item || isCustomMode);
  if (!isOpen) return null;

  const isCustom = isCustomMode;

  const handlePhoto = async (
    e: ChangeEvent<HTMLInputElement>,
    setter: (value: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError('');
    try {
      const compressed = await compressImage(file);
      setter(compressed);
    } catch {
      setPhotoError('บีบอัดรูปไม่สำเร็จ ลองถ่ายใหม่อีกครั้งครับ');
    }
  };

  const resetForm = () => {
    setCustomItemName('');
    setName('');
    setSid('');
    setPhone('');
    setQty(1);
    setReturnDate(today());
    setItemPhoto('');
    setBorrowerPhoto('');
    setPhotoError('');
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (isCustom && (!itemPhoto || !borrowerPhoto)) {
      setPhotoError('กรุณาถ่ายรูปของที่ยืมและรูปหน้าผู้ยืมให้ครบก่อนส่งครับ');
      return;
    }

    setPhotoError('');
    setBusy(true);
    try {
      await onSubmit({
        itemId: isCustom ? 'CUSTOM' : item!.id,
        itemName: isCustom ? customItemName.trim() : item!.name,
        isCustomItem: isCustom,
        itemPhoto: itemPhoto || undefined,
        borrowerPhoto: borrowerPhoto || undefined,
        borrowerName: name,
        borrowerId: sid,
        borrowerPhone: phone,
        quantity: qty,
        returnDate,
      });
      resetForm();
      onClose();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'ส่งคำขอยืมไม่สำเร็จ ลองใหม่อีกครั้งครับ';
      setPhotoError(msg);
    } finally {
      setBusy(false);
    }
  };

  const input =
    'w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-lightBlue/50';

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

        <h3 className="text-base font-bold text-slate-800">
          {isCustom ? 'ยืมของนอกรายการ (ไม่ตัดสต๊อก)' : 'ส่งคำขอยืมอุปกรณ์'}
        </h3>
        <p className="text-xs text-brand-lightBlue font-semibold mb-4">
          {isCustom
            ? 'เช่น พานพุ่ม อุปกรณ์พิธีการ หรือของที่ไม่ได้อยู่ในคลังกีฬา'
            : `${item!.name} (เหลือ ${item!.availableQuantity} ชิ้น)`}
        </p>

        <form onSubmit={submit} className="space-y-3">
          {isCustom && (
            <label className="block text-xs font-semibold text-slate-600">
              ชื่อของที่ยืม *
              <input
                required
                value={customItemName}
                onChange={(e) => setCustomItemName(e.target.value)}
                placeholder="เช่น พานพุ่มสีทอง, โต๊ะพับ"
                className={`${input} mt-1 font-normal`}
              />
            </label>
          )}

          <label className="block text-xs font-semibold text-slate-600">
            ชื่อ - นามสกุล ผู้ขอยืม *
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="เช่น สมชาย ใจดี"
              className={`${input} mt-1 font-normal`}
            />
          </label>

          <label className="block text-xs font-semibold text-slate-600">
            รหัสนักศึกษา / พนักงาน *
            <input
              required
              value={sid}
              onChange={(e) => setSid(e.target.value)}
              placeholder="เช่น 65010203"
              className={`${input} mt-1 font-normal`}
            />
          </label>

          <label className="block text-xs font-semibold text-slate-600">
            เบอร์โทรศัพท์ติดต่อ *
            <input
              required
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="เช่น 081-234-5678"
              className={`${input} mt-1 font-normal`}
            />
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-semibold text-slate-600">
              จำนวน (ชิ้น) *
              <input
                required
                type="number"
                min={1}
                max={isCustom ? 999 : item!.availableQuantity}
                value={qty}
                onChange={(e) => setQty(Number(e.target.value))}
                className={`${input} mt-1 font-normal`}
              />
            </label>
            <label className="block text-xs font-semibold text-slate-600">
              กำหนดวันที่คืน *
              <input
                required
                type="date"
                min={today()}
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
                className={`${input} mt-1 font-normal`}
              />
            </label>
          </div>

          {isCustom && (
            <div className="grid grid-cols-2 gap-3 pt-1">
              <label className="block text-xs font-semibold text-slate-600">
                <span className="flex items-center gap-1">
                  <Camera className="w-3.5 h-3.5" /> รูปของที่ยืม *
                </span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => handlePhoto(e, setItemPhoto)}
                  className="mt-1 block w-full text-[11px] text-slate-500 file:mr-2 file:py-1.5 file:px-2.5 file:rounded-lg file:border-0 file:bg-slate-100 file:text-slate-700"
                />
                {itemPhoto && (
                  <img
                    src={itemPhoto}
                    alt="รูปของที่ยืม"
                    className="mt-2 h-24 w-full rounded-xl object-cover border border-slate-200"
                  />
                )}
              </label>

              <label className="block text-xs font-semibold text-slate-600">
                <span className="flex items-center gap-1">
                  <Camera className="w-3.5 h-3.5" /> รูปหน้าผู้ยืม *
                </span>
                <input
                  type="file"
                  accept="image/*"
                  capture="user"
                  onChange={(e) => handlePhoto(e, setBorrowerPhoto)}
                  className="mt-1 block w-full text-[11px] text-slate-500 file:mr-2 file:py-1.5 file:px-2.5 file:rounded-lg file:border-0 file:bg-slate-100 file:text-slate-700"
                />
                {borrowerPhoto && (
                  <img
                    src={borrowerPhoto}
                    alt="รูปหน้าผู้ยืม"
                    className="mt-2 h-24 w-full rounded-xl object-cover border border-slate-200"
                  />
                )}
              </label>
            </div>
          )}

          {photoError && (
            <p className="text-xs text-rose-600 font-medium">{photoError}</p>
          )}

          <div className="pt-2 flex space-x-2.5">
            <button
              type="button"
              onClick={handleClose}
              className="w-1/2 py-2 border border-slate-200 text-slate-600 rounded-xl text-sm"
            >
              ยกเลิก
            </button>
            <button
              disabled={busy}
              className="w-1/2 py-2 bg-brand-orange hover:bg-brand-orangeHover disabled:opacity-60 text-white rounded-xl text-sm font-medium shadow-sm"
            >
              {busy ? 'กำลังส่ง...' : 'ส่งคำขอยืม'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}