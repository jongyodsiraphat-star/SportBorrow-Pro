import { FormEvent, useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, X } from 'lucide-react';
import type { Equipment } from '../types';

interface Props {
  equipment: Equipment[];
  onSave: (id: string | null, data: Partial<Equipment>) => Promise<void>;
  onDelete: (item: Equipment) => void;
}

const DEFAULT_CATEGORIES = [
  'ฟุตบอล/ฟุตซอล',
  'บาสเกตบอล',
  'แบดมินตัน',
  'ปิงปอง',
  'ตะกร้อ',
  'วอลเลย์บอล',
  'อื่นๆ',
];

const empty = { name: '', category: '', totalQuantity: 1, location: '', image: '' };

// หน้าจัดการสต็อก (Admin): เพิ่ม / แก้ไข / ลบ อุปกรณ์
export default function InventoryView({ equipment, onSave, onDelete }: Props) {
  const [editing, setEditing] = useState<Equipment | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);

  const categories = useMemo(() => {
    const existing = equipment.map((e) => e.category).filter(Boolean);
    return Array.from(new Set([...DEFAULT_CATEGORIES, ...existing]));
  }, [equipment]);

  const openNew = () => {
    setEditing(null);
    setForm(empty);
    setOpen(true);
  };
  const openEdit = (e: Equipment) => {
    setEditing(e);
    setForm({
      name: e.name,
      category: e.category,
      totalQuantity: e.totalQuantity,
      location: e.location,
      image: e.image,
    });
    setOpen(true);
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    setBusy(true);
    try {
      await onSave(editing?.id ?? null, form);
      setOpen(false);
    } catch {
      /* แจ้ง error ที่ App แล้ว */
    } finally {
      setBusy(false);
    }
  };

  const input =
    'w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-lightBlue/50 mt-1 font-normal';

  return (
    <div className="space-y-4">
      <div className="bg-white p-4 rounded-2xl border border-slate-100 flex items-center justify-between">
        <h2 className="text-base font-bold text-slate-800">
          จัดการสต็อกอุปกรณ์ ({equipment.length} รายการ)
        </h2>
        <button
          onClick={openNew}
          className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center space-x-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>เพิ่มอุปกรณ์</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-100">
              <tr>
                <th className="py-3 px-4">อุปกรณ์</th>
                <th className="py-3 px-4">หมวดหมู่</th>
                <th className="py-3 px-4">ที่เก็บ</th>
                <th className="py-3 px-4 text-center">คงเหลือ / ทั้งหมด</th>
                <th className="py-3 px-4 text-center">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {equipment.map((e) => (
                <tr key={e.id} className="hover:bg-slate-50">
                  <td className="py-3 px-4">
                    <div className="flex items-center space-x-3">
                      <img
                        src={e.image}
                        alt=""
                        className="w-10 h-10 rounded-lg object-cover bg-slate-100"
                      />
                      <div>
                        <div className="font-semibold">{e.name}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{e.id}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4">{e.category}</td>
                  <td className="py-3 px-4">{e.location}</td>
                  <td className="py-3 px-4 text-center font-bold">
                    <span
                      className={
                        e.availableQuantity === 0 ? 'text-rose-600' : 'text-emerald-600'
                      }
                    >
                      {e.availableQuantity}
                    </span>{' '}
                    / {e.totalQuantity}
                  </td>
                  <td className="py-3 px-4 text-center whitespace-nowrap">
                    <button
                      onClick={() => openEdit(e)}
                      className="p-2 bg-slate-100 hover:bg-slate-200 rounded-lg mr-1"
                      title="แก้ไข"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onDelete(e)}
                      className="p-2 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg"
                      title="ลบ"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setOpen(false)}
              className="absolute top-4 right-4 text-slate-400 p-2"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-base font-bold mb-4">
              {editing ? 'แก้ไขอุปกรณ์' : 'เพิ่มอุปกรณ์ใหม่'}
            </h3>
            <form onSubmit={submit} className="space-y-3">
              <label className="block text-xs font-semibold text-slate-600">
                ชื่ออุปกรณ์ *
                <input
                  required
                  className={input}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </label>
              <label className="block text-xs font-semibold text-slate-600">
                หมวดหมู่ *
                <input
                  required
                  className={input}
                  list="cats"
                  placeholder="เช่น ฟุตบอล/ฟุตซอล หรือ อื่นๆ"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                />
                <datalist id="cats">
                  {categories.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </label>
              <div className="flex flex-wrap gap-1.5">
                {categories.map((c) => (
                  <button
                    type="button"
                    key={c}
                    onClick={() => setForm({ ...form, category: c })}
                    className={`px-2 py-1 rounded-lg text-[11px] border transition ${
                      form.category === c
                        ? 'bg-brand-orange text-white border-brand-orange'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-semibold text-slate-600">
                  จำนวนทั้งหมด *
                  <input
                    required
                    type="number"
                    min={0}
                    className={input}
                    value={form.totalQuantity}
                    onChange={(e) =>
                      setForm({ ...form, totalQuantity: Number(e.target.value) })
                    }
                  />
                </label>
                <label className="block text-xs font-semibold text-slate-600">
                  ที่เก็บ
                  <input
                    className={input}
                    placeholder="ตู้ A1 - ชั้น 1"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                  />
                </label>
              </div>
              <label className="block text-xs font-semibold text-slate-600">
                ลิงก์รูปภาพ
                <input
                  className={input}
                  placeholder="https://..."
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                />
              </label>
              <div className="pt-2 flex space-x-2.5">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="w-1/2 py-2 border border-slate-200 text-slate-600 rounded-xl text-sm"
                >
                  ยกเลิก
                </button>
                <button
                  disabled={busy}
                  className="w-1/2 py-2 bg-brand-orange hover:bg-brand-orangeHover disabled:opacity-60 text-white rounded-xl text-sm font-medium"
                >
                  บันทึก
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}