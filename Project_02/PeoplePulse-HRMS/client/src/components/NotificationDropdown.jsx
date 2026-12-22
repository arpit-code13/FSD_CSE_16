import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CalendarDays, Megaphone, Wallet, Info, CheckCheck } from 'lucide-react';
import { get, put } from '../services/api';
import { timeAgo } from '../utils/format';
import { cx } from './ui';

const ICON = { LEAVE: CalendarDays, PAYROLL: Wallet, ANNOUNCEMENT: Megaphone, SYSTEM: Info, GENERAL: Info };

export default function NotificationDropdown() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const ref = useRef(null);
  const nav = useNavigate();

  const load = useCallback(async () => { try { const r = await get('/notifications', { limit: 6 }); setItems(r.data); setUnread(r.unreadCount); } catch { /* keep old list */ } }, []);
  useEffect(() => { load(); const t = setInterval(load, 60000); return () => clearInterval(t); }, [load]);
  useEffect(() => {
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const openItem = async (n) => {
    if (!n.isRead) { await put(`/notifications/${n._id}/read`).catch(() => {}); load(); }
    setOpen(false);
    if (n.link) nav(n.link);
  };
  const readAll = async () => { await put('/notifications/read-all'); load(); };

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => { setOpen(!open); if (!open) load(); }} className="relative h-10 w-10 grid place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50" aria-label="Notifications">
        <Bell className="h-[18px] w-[18px]" />
        {unread > 0 && <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-semibold grid place-items-center ring-2 ring-white">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-[360px] max-w-[92vw] bg-white rounded-2xl border border-slate-200 shadow-pop z-50 animate-pop overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
            <p className="font-semibold text-slate-900">Notifications {unread > 0 && <span className="text-xs text-brand-600 font-medium ml-1">{unread} new</span>}</p>
            {unread > 0 && <button onClick={readAll} className="text-xs text-brand-600 font-medium hover:underline inline-flex items-center gap-1"><CheckCheck className="h-3.5 w-3.5" />Mark all read</button>}
          </div>
          <div className="max-h-[360px] overflow-y-auto divide-y divide-slate-100">
            {items.length === 0 && <p className="text-sm text-slate-500 text-center py-10">You're all caught up.</p>}
            {items.map((n) => { const I = ICON[n.type] || Info; return (
              <button key={n._id} onClick={() => openItem(n)} className={cx('w-full text-left flex gap-3 px-4 py-3 hover:bg-slate-50', !n.isRead && 'bg-brand-50/40')}>
                <div className="h-9 w-9 rounded-xl bg-brand-50 text-brand-600 grid place-items-center shrink-0"><I className="h-4 w-4" /></div>
                <div className="min-w-0"><p className="text-sm font-medium text-slate-900 flex items-center gap-2">{n.title}{!n.isRead && <span className="h-2 w-2 rounded-full bg-brand-500" />}</p><p className="text-xs text-slate-500 line-clamp-2 mt-0.5">{n.message}</p><p className="text-[11px] text-slate-400 mt-1">{timeAgo(n.createdAt)}</p></div>
              </button>); })}
          </div>
          <button onClick={() => { setOpen(false); nav('/notifications'); }} className="w-full py-3 text-sm font-medium text-brand-600 border-t border-slate-100 hover:bg-slate-50">View all notifications</button>
        </div>
      )}
    </div>
  );
}
