import { Trophy, Boxes, ClipboardList, Database, UserCog, LogOut } from 'lucide-react';
import type { Tab } from '../types';

interface Props {
  tab: Tab;
  setTab: (t: Tab) => void;
  isAdmin: boolean;
  onToggleAdmin: () => void;
  pendingCount: number;
  connected: boolean;
}

export default function Header({ tab, setTab, isAdmin, onToggleAdmin, pendingCount, connected }: Props) {
  const items: { id: Tab; label: string; short: string; icon: typeof Boxes; admin: boolean }[] = [
    { id: 'catalog', label: 'รายการอุปกรณ์', short: 'อุปกรณ์', icon: Boxes, admin: false },
    { id: 'requests', label: 'คำขอและประวัติการยืม', short: 'คำขอ', icon: ClipboardList, admin: true },
    { id: 'inventory', label: 'จัดการสต็อก', short: 'สต็อก', icon: Database, admin: true }
  ];
  const visible = items.filter(i => !i.admin || isAdmin);

  return (
    <>
      <header className="bg-brand-blue text-white shadow-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setTab('catalog')}>
            <div className="bg-brand-orange p-2 rounded-xl shadow-md">
              <Trophy className="w-5 h-5" />
            </div>
            <span className="text-lg sm:text-xl font-bold tracking-wide">
              Sport<span className="text-brand-orange">Borrow</span>
            </span>
            <span className="hidden sm:inline-block text-xs bg-blue-900/80 text-blue-200 px-2.5 py-0.5 rounded-full border border-blue-700">
              {isAdmin ? 'ผู้ดูแลระบบ (Admin)' : 'ผู้ใช้งานทั่วไป'}
            </span>
            <span
              title={connected ? 'เชื่อมต่อหลังบ้านแล้ว' : 'ยังเชื่อมต่อหลังบ้านไม่ได้'}
              className={`hidden sm:block w-2 h-2 rounded-full ${connected ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'}`}
            />
          </div>

          <div className="flex items-center space-x-2 sm:space-x-3">
            <nav className="hidden md:flex space-x-1.5">
              {visible.map(i => (
                <button
                  key={i.id}
                  onClick={() => setTab(i.id)}
                  className={`px-3.5 py-2 rounded-xl text-sm font-medium transition flex items-center space-x-2 ${
                    tab === i.id ? 'bg-white/15' : 'text-blue-100 hover:bg-white/10'
                  }`}
                >
                  <i.icon className="w-4 h-4" />
                  <span>{i.label}</span>
                  {i.id === 'requests' && pendingCount > 0 && (
                    <span className="bg-amber-500 text-slate-950 text-xs px-2 py-0.5 rounded-full font-bold">{pendingCount}</span>
                  )}
                </button>
              ))}
            </nav>
            <button
              onClick={onToggleAdmin}
              className={`px-3.5 py-2 font-bold rounded-xl text-xs sm:text-sm flex items-center space-x-1.5 shadow-md active:scale-95 transition ${
                isAdmin ? 'bg-rose-600 hover:bg-rose-700 text-white' : 'bg-amber-500 hover:bg-amber-600 text-slate-950'
              }`}
            >
              {isAdmin ? <LogOut className="w-4 h-4" /> : <UserCog className="w-4 h-4" />}
              <span>{isAdmin ? 'ออกจาก Admin' : 'เข้า Admin'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* เมนูล่างสำหรับมือถือ */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 shadow-xl z-40 px-2 py-1.5 flex justify-around">
        {visible.map(i => (
          <button
            key={i.id}
            onClick={() => setTab(i.id)}
            className={`relative flex flex-col items-center text-xs py-1 px-3 ${tab === i.id ? 'text-brand-blue font-bold' : 'text-slate-400'}`}
          >
            <i.icon className="w-5 h-5 mb-0.5" />
            <span>{i.short}</span>
            {i.id === 'requests' && pendingCount > 0 && (
              <span className="absolute top-0 right-1 bg-amber-500 text-slate-950 text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold">
                {pendingCount}
              </span>
            )}
          </button>
        ))}
      </nav>
    </>
  );
}
