import { useEffect } from 'react';
import { AlertTriangle, ChevronLeft, ChevronRight, Inbox, Loader2, RefreshCw, Search, X } from 'lucide-react';
import { initials } from '../utils/format';

export const cx = (...c) => c.filter(Boolean).join(' ');

/* ---------- surfaces ---------- */
export const Card = ({ className, children }) => <div className={cx('card', className)}>{children}</div>;
export const CardHeader = ({ title, subtitle, action }) => (
  <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3">
    <div><h3 className="text-[15px] font-semibold text-slate-900">{title}</h3>{subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}</div>
    {action}
  </div>
);
export const PageHeader = ({ title, subtitle, actions }) => (
  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
    <div><h1 className="text-2xl font-semibold text-slate-900 tracking-tight">{title}</h1>{subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}</div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

/* ---------- identity + status ---------- */
const AV = ['bg-indigo-100 text-indigo-700', 'bg-violet-100 text-violet-700', 'bg-sky-100 text-sky-700', 'bg-emerald-100 text-emerald-700', 'bg-amber-100 text-amber-700', 'bg-rose-100 text-rose-700'];
export function Avatar({ name, src, size = 'md' }) {
  const s = { sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-16 w-16 text-lg', xl: 'h-24 w-24 text-2xl' }[size];
  const tone = AV[(name || '?').charCodeAt(0) % AV.length];
  if (src) return <img src={src} alt={name} className={cx('rounded-full object-cover shrink-0', s)} onError={(e) => { e.currentTarget.style.display = 'none'; }} />;
  return <div className={cx('rounded-full grid place-items-center font-semibold shrink-0', s, tone)}>{initials(name)}</div>;
}

const TONES = {
  green: 'bg-emerald-50 text-emerald-700', amber: 'bg-amber-50 text-amber-700', red: 'bg-red-50 text-red-700',
  slate: 'bg-slate-100 text-slate-600', indigo: 'bg-indigo-50 text-indigo-700', violet: 'bg-violet-50 text-violet-700', sky: 'bg-sky-50 text-sky-700',
};
const STATUS_TONE = {
  Active: 'green', Present: 'green', Approved: 'green', Paid: 'green',
  Pending: 'amber', Probation: 'amber', Late: 'amber', 'Half Day': 'amber',
  Rejected: 'red', Absent: 'red', Terminated: 'red',
  'On Leave': 'violet', Inactive: 'slate', Cancelled: 'slate', Weekend: 'slate', Upcoming: 'slate',
  ADMIN: 'indigo', MANAGER: 'violet', EMPLOYEE: 'sky',
};
export const Badge = ({ tone, children }) => {
  const t = tone || STATUS_TONE[children] || 'slate';
  return <span className={cx('badge', TONES[t])}><span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />{children}</span>;
};

/* ---------- loading / empty / error ---------- */
export const Spinner = ({ className }) => <Loader2 className={cx('animate-spin', className || 'h-4 w-4')} />;
export const Skeleton = ({ className }) => <div className={cx('relative overflow-hidden rounded-lg bg-slate-200/70 before:absolute before:inset-0 before:-translate-x-full before:animate-[shimmer_1.4s_infinite] before:bg-gradient-to-r before:from-transparent before:via-white/60 before:to-transparent', className)} />;
export const CardSkeleton = ({ n = 4 }) => (
  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: n }).map((_, i) => <Card key={i} className="p-5 space-y-3"><Skeleton className="h-4 w-24" /><Skeleton className="h-8 w-20" /><Skeleton className="h-3 w-32" /></Card>)}</div>
);
export const PageSkeleton = () => (<div className="space-y-6"><Skeleton className="h-8 w-60" /><CardSkeleton /><div className="grid gap-4 lg:grid-cols-3"><Skeleton className="h-72 lg:col-span-2 rounded-2xl" /><Skeleton className="h-72 rounded-2xl" /></div></div>);
export const EmptyState = ({ icon: Icon = Inbox, title, text, action }) => (
  <div className="flex flex-col items-center text-center py-14 px-6">
    <div className="h-12 w-12 rounded-2xl bg-brand-50 text-brand-600 grid place-items-center mb-4"><Icon className="h-6 w-6" /></div>
    <h4 className="font-semibold text-slate-900">{title}</h4>
    {text && <p className="text-sm text-slate-500 mt-1 max-w-sm">{text}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);
export const ErrorState = ({ message, onRetry }) => (
  <div className="flex flex-col items-center text-center py-14 px-6">
    <div className="h-12 w-12 rounded-2xl bg-red-50 text-red-600 grid place-items-center mb-4"><AlertTriangle className="h-6 w-6" /></div>
    <h4 className="font-semibold text-slate-900">Couldn't load this page</h4>
    <p className="text-sm text-slate-500 mt-1 max-w-sm">{message}</p>
    {onRetry && <button className="btn-secondary mt-4" onClick={onRetry}><RefreshCw className="h-4 w-4" />Try again</button>}
  </div>
);

/* ---------- forms ---------- */
export const Field = ({ label, error, hint, required, children, className }) => (
  <div className={className}>
    {label && <label className="label">{label}{required && <span className="text-red-500"> *</span>}</label>}
    {children}
    {error ? <p className="text-xs text-red-600 mt-1">{error}</p> : hint ? <p className="text-xs text-slate-400 mt-1">{hint}</p> : null}
  </div>
);
export const Input = ({ error, className, ...p }) => <input className={cx('input', error && 'input-error', className)} {...p} />;
export const Select = ({ error, className, children, ...p }) => <select className={cx('input', error && 'input-error', className)} {...p}>{children}</select>;
export const Textarea = ({ error, className, ...p }) => <textarea rows={3} className={cx('input', error && 'input-error', className)} {...p} />;
export const SearchInput = ({ value, onChange, placeholder = 'Search…', className }) => (
  <div className={cx('relative', className)}>
    <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
    <input className="input pl-10" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
  </div>
);

/* ---------- overlays ---------- */
export function Modal({ open, onClose, title, subtitle, children, footer, size = 'md' }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  const w = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl' }[size];
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-navy-950/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className={cx('relative bg-white rounded-2xl shadow-pop w-full max-h-[90vh] flex flex-col animate-pop', w)}>
        <div className="flex items-start justify-between px-6 pt-5 pb-4 border-b border-slate-100">
          <div><h3 className="text-base font-semibold text-slate-900">{title}</h3>{subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}</div>
          <button onClick={onClose} className="p-1.5 -mr-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        <div className="px-6 py-5 overflow-y-auto">{children}</div>
        {footer && <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-2 bg-slate-50/60 rounded-b-2xl">{footer}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmText = 'Confirm', danger, loading, children }) {
  return (
    <Modal open={open} onClose={onClose} size="sm" title={title}
      footer={<><button className="btn-secondary" onClick={onClose} disabled={loading}>Cancel</button><button className={danger ? 'btn-danger' : 'btn-primary'} onClick={onConfirm} disabled={loading}>{loading && <Spinner />}{confirmText}</button></>}>
      <div className="flex gap-3">
        <div className={cx('h-10 w-10 rounded-full grid place-items-center shrink-0', danger ? 'bg-red-50 text-red-600' : 'bg-brand-50 text-brand-600')}><AlertTriangle className="h-5 w-5" /></div>
        <div className="text-sm text-slate-600 pt-1.5 flex-1">{message}{children}</div>
      </div>
    </Modal>
  );
}

/* ---------- navigation helpers ---------- */
export function Pagination({ pagination, onChange }) {
  if (!pagination || pagination.total === 0) return null;
  const { page, pages, total, limit } = pagination;
  const from = (page - 1) * limit + 1; const to = Math.min(page * limit, total);
  return (
    <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-t border-slate-100 text-sm text-slate-500">
      <span>Showing <b className="text-slate-700">{from}–{to}</b> of <b className="text-slate-700">{total}</b></span>
      <div className="flex items-center gap-1">
        <button className="btn-secondary btn-sm" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></button>
        <span className="px-3 text-xs">Page {page} of {pages}</span>
        <button className="btn-secondary btn-sm" disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" /></button>
      </div>
    </div>
  );
}

export const Tabs = ({ tabs, value, onChange }) => (
  <div className="inline-flex p-1 bg-slate-100 rounded-xl gap-1 overflow-x-auto max-w-full">
    {tabs.map((t) => (
      <button key={t.value} onClick={() => onChange(t.value)} className={cx('px-3.5 py-1.5 rounded-lg text-sm font-medium transition whitespace-nowrap', value === t.value ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700')}>
        {t.label}{t.count !== undefined && <span className="ml-1.5 text-xs text-slate-400">{t.count}</span>}
      </button>
    ))}
  </div>
);

/* ---------- metrics ---------- */
const STAT = { indigo: 'bg-indigo-50 text-indigo-600', green: 'bg-emerald-50 text-emerald-600', amber: 'bg-amber-50 text-amber-600', red: 'bg-red-50 text-red-600', violet: 'bg-violet-50 text-violet-600', sky: 'bg-sky-50 text-sky-600' };
export const StatCard = ({ label, value, icon: Icon, tone = 'indigo', sub }) => (
  <Card className="p-5">
    <div className="flex items-center justify-between">
      <p className="text-sm text-slate-500">{label}</p>
      {Icon && <div className={cx('h-9 w-9 rounded-xl grid place-items-center', STAT[tone])}><Icon className="h-[18px] w-[18px]" /></div>}
    </div>
    <p className="text-[28px] leading-none font-semibold text-slate-900 mt-3 tracking-tight">{value}</p>
    {sub && <div className="text-xs text-slate-500 mt-2">{sub}</div>}
  </Card>
);

// Segmented bar like "Active / Inactive / On leave" in the reference dashboards.
export function SegBar({ items }) {
  const total = items.reduce((s, i) => s + i.value, 0) || 1;
  return (
    <div>
      <div className="flex h-2 rounded-full overflow-hidden bg-slate-100 gap-0.5">{items.map((i) => <div key={i.label} style={{ width: `${(i.value / total) * 100}%`, background: i.color }} />)}</div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3">{items.map((i) => <span key={i.label} className="text-xs text-slate-600 inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: i.color }} />{i.label} <b className="text-slate-800">{i.value}</b></span>)}</div>
    </div>
  );
}

export const Progress = ({ value, color = '#4F46E5' }) => (
  <div className="h-2 rounded-full bg-slate-100 overflow-hidden"><div className="h-full rounded-full transition-all" style={{ width: `${Math.min(Math.max(value, 0), 100)}%`, background: color }} /></div>
);
