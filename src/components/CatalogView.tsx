import { useMemo, useState } from 'react';
import { Search, MapPin, Package, Camera } from 'lucide-react';
import type { Equipment } from '../types';

interface Props {
  equipment: Equipment[];
  onBorrow: (item: Equipment) => void;
  onBorrowCustom: () => void;
}

// หน้ารายการอุปกรณ์ (ผู้ใช้ทั่วไปกด "ขอยืมอุปกรณ์" หรือ "ยืมของนอกรายการ")
export default function CatalogView({ equipment, onBorrow, onBorrowCustom }: Props) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(equipment.map((e) => e.category)))],
    [equipment]
  );
  const filtered = equipment.filter((e) => {
    const q = query.trim().toLowerCase();
    const okCat = category === 'all' || e.category === category;
    const okQ =
      !q ||
      e.name.toLowerCase().includes(q) ||
      e.location.toLowerCase().includes(q) ||
      e.category.toLowerCase().includes(q);
    return okCat && okQ;
  });

  return (
    <div className="space-y-6">
      <div className="bg-white p-4 rounded-2xl border border-slate-100 flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ค้นหาอุปกรณ์..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-lightBlue/50"
          />
        </div>
        <div className="flex items-center space-x-1.5 overflow-x-auto scrollbar-none">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                category === c
                  ? 'bg-brand-blue text-white'
                  : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {c === 'all' ? 'ทั้งหมด' : c}
            </button>
          ))}
        </div>
        <button
          onClick={onBorrowCustom}
          className="px-3.5 py-2 rounded-xl text-xs font-bold bg-brand-orange hover:bg-brand-orangeHover text-white whitespace-nowrap flex items-center justify-center gap-1.5 shadow-sm transition"
        >
          <Camera className="w-4 h-4" />
          <span>ยืมของนอกรายการ</span>
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-100 text-slate-400">
          <Package className="w-10 h-10 mx-auto mb-2" />
          <p>ไม่พบอุปกรณ์ที่ค้นหา</p>
          <button
            onClick={onBorrowCustom}
            className="mt-4 px-4 py-2 rounded-xl text-xs font-bold bg-brand-orange hover:bg-brand-orangeHover text-white inline-flex items-center gap-1.5 transition"
          >
            <Camera className="w-4 h-4" />
            <span>ยืมของนอกรายการ (ถ่ายรูปหลักฐาน)</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((item) => {
            const available = item.availableQuantity > 0;
            return (
              <div
                key={item.id}
                className="bg-white rounded-3xl overflow-hidden border border-slate-100 p-4 flex flex-col"
              >
                <div className="relative">
                  <img
                    src={item.image}
                    alt={item.name}
                    loading="lazy"
                    onError={(e) =>
                      ((e.target as HTMLImageElement).src =
                        'https://images.unsplash.com/photo-1517649763962-0c623266ddc0?w=600&q=80')
                    }
                    className="w-full h-36 object-cover rounded-2xl mb-3"
                  />
                  <span
                    className={`absolute top-2 right-2 text-[11px] font-bold px-2.5 py-1 rounded-xl text-white ${
                      available ? 'bg-emerald-600/90' : 'bg-rose-600/90'
                    }`}
                  >
                    {available
                      ? `คงเหลือ ${item.availableQuantity}/${item.totalQuantity}`
                      : 'ถูกยืมหมด'}
                  </span>
                </div>
                <span className="text-[11px] text-brand-lightBlue font-semibold">
                  {item.category}
                </span>
                <h3 className="font-bold text-sm mb-1">{item.name}</h3>
                <p className="text-xs text-slate-400 mb-3 flex items-center">
                  <MapPin className="w-3.5 h-3.5 mr-1 text-brand-orange" />
                  {item.location}
                </p>
                <button
                  disabled={!available}
                  onClick={() => onBorrow(item)}
                  className="mt-auto w-full py-2 rounded-xl text-xs font-bold bg-brand-orange hover:bg-brand-orangeHover text-white disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed transition"
                >
                  {available ? 'ขอยืมอุปกรณ์' : 'ของหมดชั่วคราว'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
