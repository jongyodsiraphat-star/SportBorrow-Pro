import { CheckCircle, AlertCircle, Bell, X } from 'lucide-react';
import type { ToastItem } from '../types';

interface Props {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
}

// กล่องแจ้งเตือน (Toast) มุมขวาล่าง
export default function Notifications({ toasts, onDismiss }: Props) {
  return (
    <div className="fixed bottom-20 md:bottom-5 right-4 z-50 space-y-2 w-[calc(100%-2rem)] sm:w-auto sm:max-w-sm">
      {toasts.map(t => (
        <div key={t.id} className="flex items-center space-x-3 bg-slate-800 text-white px-4 py-3 rounded-2xl shadow-xl text-sm">
          {t.type === 'success' && <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />}
          {t.type === 'error' && <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />}
          {t.type === 'info' && <Bell className="w-5 h-5 text-amber-400 shrink-0" />}
          <span className="flex-1">{t.message}</span>
          <button onClick={() => onDismiss(t.id)} className="text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
