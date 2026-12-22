import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Menu, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { NAV } from '../utils/nav';
import NotificationDropdown from './NotificationDropdown';
import { Avatar } from './ui';

export default function Navbar({ onMenu }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const items = NAV[user.role].flatMap((s) => s.items);
  const current = items.filter((i) => pathname === i.to || pathname.startsWith(`${i.to}/`)).sort((a, b) => b.to.length - a.to.length)[0];
  const searchTarget = user.role === 'ADMIN' ? '/employees' : user.role === 'MANAGER' ? '/team' : null;

  const submit = (e) => { e.preventDefault(); if (q.trim() && searchTarget) { nav(`${searchTarget}?search=${encodeURIComponent(q.trim())}`); setQ(''); } };

  return (
    <header className="sticky top-0 z-20 h-16 bg-white/85 backdrop-blur border-b border-slate-200/80 px-4 lg:px-6 flex items-center gap-4">
      <button className="lg:hidden h-10 w-10 grid place-items-center rounded-xl border border-slate-200" onClick={onMenu} aria-label="Open menu"><Menu className="h-5 w-5" /></button>
      <p className="hidden sm:block text-sm text-slate-500 min-w-0 truncate">PeoplePulse <span className="mx-1.5 text-slate-300">/</span> <span className="text-slate-900 font-medium">{current?.label || 'Page'}</span></p>
      <div className="flex-1" />
      {searchTarget && (
        <form onSubmit={submit} className="relative hidden md:block w-72">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search employees…" className="input pl-10 py-2 bg-slate-50 border-transparent" />
        </form>
      )}
      <NotificationDropdown />
      <button onClick={() => nav('/profile')} className="hidden sm:flex items-center gap-2.5 pl-1 pr-3 py-1 rounded-xl hover:bg-slate-100 transition" aria-label="My profile">
        <Avatar name={user.name} src={user.employee?.avatar} size="sm" />
        <span className="text-sm font-medium text-slate-700 max-w-[130px] truncate">{user.name.split(' ')[0]}</span>
      </button>
    </header>
  );
}
