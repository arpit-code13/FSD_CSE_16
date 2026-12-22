import { NavLink } from 'react-router-dom';
import { LogOut, X, Activity } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { NAV, ROLE_LABEL } from '../utils/nav';
import { Avatar, cx } from './ui';

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  return (
    <>
      {open && <div className="fixed inset-0 bg-navy-950/60 z-30 lg:hidden" onClick={onClose} />}
      <aside className={cx('fixed inset-y-0 left-0 z-40 w-[264px] bg-navy-900 text-slate-300 flex flex-col transition-transform lg:translate-x-0 lg:sticky lg:top-0 lg:h-screen shrink-0', open ? 'translate-x-0' : '-translate-x-full')}>
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/5">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-brand-500 to-violet-500 grid place-items-center shadow-lg shadow-brand-600/30"><Activity className="h-5 w-5 text-white" /></div>
            <div><p className="text-white font-semibold leading-none tracking-tight">PeoplePulse</p><p className="text-[11px] text-slate-400 mt-1">HRMS</p></div>
          </div>
          <button className="lg:hidden text-slate-400" onClick={onClose} aria-label="Close menu"><X className="h-5 w-5" /></button>
        </div>
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
          {NAV[user.role].map((sec) => (
            <div key={sec.title}>
              <p className="px-3 mb-1.5 text-[11px] font-medium text-slate-500">{sec.title}</p>
              <div className="space-y-0.5">
                {sec.items.map(({ to, label, icon: Icon }) => (
                  <NavLink key={to} to={to} end={['/dashboard', '/attendance', '/payroll', '/employees'].includes(to)} onClick={onClose}
                    className={({ isActive }) => cx('flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition', isActive ? 'bg-brand-600 text-white shadow-md shadow-brand-600/20' : 'text-slate-400 hover:bg-white/5 hover:text-white')}>
                    <Icon className="h-[18px] w-[18px]" />{label}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>
        <div className="p-3 border-t border-white/5">
          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white/5">
            <Avatar name={user.name} src={user.employee?.avatar} size="sm" />
            <div className="min-w-0 flex-1"><p className="text-sm font-medium text-white truncate">{user.name}</p><p className="text-xs text-slate-400 truncate">{ROLE_LABEL[user.role]}</p></div>
          </div>
          <button onClick={logout} className="mt-2 w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-300 bg-white/5 hover:bg-red-500/15 hover:text-red-300 transition"><LogOut className="h-4 w-4" />Log out</button>
        </div>
      </aside>
    </>
  );
}
