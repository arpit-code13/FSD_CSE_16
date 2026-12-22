import { Activity, CalendarCheck, ShieldCheck, Wallet } from 'lucide-react';

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-[1.05fr_1fr]">
      <div className="hidden lg:flex flex-col justify-between bg-navy-900 text-white p-12 relative overflow-hidden">
        <div className="absolute -top-32 -right-24 h-96 w-96 rounded-full bg-brand-600/25 blur-3xl" />
        <div className="absolute bottom-0 -left-20 h-80 w-80 rounded-full bg-violet-500/15 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-brand-500 to-violet-500 grid place-items-center"><Activity className="h-5 w-5" /></div>
          <span className="text-lg font-semibold tracking-tight">PeoplePulse</span>
        </div>
        <div className="relative max-w-md">
          <h1 className="text-4xl font-semibold leading-tight tracking-tight">Smarter people management. Simplified workflows.</h1>
          <p className="text-slate-400 mt-4 leading-relaxed">One place for attendance, leave and payroll, with a dashboard for every role in your organisation.</p>
          <div className="mt-10 space-y-4">
            {[[CalendarCheck, 'Check-in, leave and approvals in a few clicks'], [Wallet, 'Accurate monthly payroll and downloadable salary slips'], [ShieldCheck, 'Role-based access for HR, managers and employees']].map(([I, t]) => (
              <div key={t} className="flex items-center gap-3 text-sm text-slate-300"><div className="h-9 w-9 rounded-lg bg-white/10 grid place-items-center"><I className="h-4 w-4" /></div>{t}</div>
            ))}
          </div>
        </div>
        <p className="relative text-xs text-slate-500">© {new Date().getFullYear()} PeoplePulse HRMS</p>
      </div>
      <div className="flex items-center justify-center p-6 bg-canvas">
        <div className="w-full max-w-[420px]">
          <div className="lg:hidden flex items-center gap-2.5 mb-8"><div className="h-9 w-9 rounded-xl bg-brand-600 grid place-items-center"><Activity className="h-5 w-5 text-white" /></div><span className="font-semibold text-lg">PeoplePulse</span></div>
          <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">{title}</h2>
          <p className="text-sm text-slate-500 mt-1.5 mb-7">{subtitle}</p>
          {children}
          {footer && <div className="text-sm text-slate-500 text-center mt-6">{footer}</div>}
        </div>
      </div>
    </div>
  );
}
