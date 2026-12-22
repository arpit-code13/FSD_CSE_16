import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { CalendarPlus, Info } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { get, post, put, errMsg } from '../../services/api';
import { Badge, Card, CardHeader, ConfirmDialog, EmptyState, Field, Input, Modal, PageHeader, Progress, Select, Spinner, StatCard, Tabs, Textarea } from '../../components/ui';
import DataTable from '../../components/DataTable';
import { fdate, fdatetime, todayISO } from '../../utils/format';

const weekdays = (s, e) => { let n = 0; for (let d = new Date(`${s}T00:00:00`); d <= new Date(`${e}T00:00:00`); d.setDate(d.getDate() + 1)) if (d.getDay() % 6) n += 1; return n; };
const useLeaves = (status = '') => useFetch(() => get('/leaves/my', { status }), [status]);

export function ApplyLeave() {
  const nav = useNavigate();
  const { data } = useLeaves();
  const [f, setF] = useState({ leaveType: 'Casual', startDate: '', endDate: '', reason: '' });
  const [err, setErr] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const days = f.startDate && f.endDate && f.endDate >= f.startDate ? weekdays(f.startDate, f.endDate) : 0;
  const bal = data?.balance?.[f.leaveType.toLowerCase()];

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!f.startDate) er.startDate = 'Select a start date'; else if (f.startDate < todayISO()) er.startDate = 'Start date cannot be in the past';
    if (!f.endDate) er.endDate = 'Select an end date'; else if (f.startDate && f.endDate < f.startDate) er.endDate = 'End date cannot be before start date';
    if (f.startDate && f.endDate && !er.endDate && days < 1) er.endDate = 'Selected range has no working days';
    if (bal !== undefined && days > bal) er.leaveType = `Only ${bal} ${f.leaveType.toLowerCase()} leave day(s) available`;
    if (f.reason.trim().length < 5) er.reason = 'Please give a reason (at least 5 characters)';
    setErr(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try { await post('/leaves', { ...f, reason: f.reason.trim() }); toast.success('Leave request submitted'); nav('/leave/history'); } catch (x) { toast.error(errMsg(x)); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Apply for leave" subtitle="Your manager and HR will be notified." />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <form onSubmit={submit} noValidate className="p-6 grid gap-4 md:grid-cols-2">
            <Field label="Leave type" required error={err.leaveType} className="md:col-span-2"><Select value={f.leaveType} onChange={set('leaveType')} error={err.leaveType}>{['Casual', 'Sick', 'Earned'].map((t) => <option key={t}>{t}</option>)}</Select></Field>
            <Field label="Start date" required error={err.startDate}><Input type="date" min={todayISO()} value={f.startDate} onChange={set('startDate')} error={err.startDate} /></Field>
            <Field label="End date" required error={err.endDate}><Input type="date" min={f.startDate || todayISO()} value={f.endDate} onChange={set('endDate')} error={err.endDate} /></Field>
            <Field label="Reason" required error={err.reason} className="md:col-span-2"><Textarea value={f.reason} maxLength={500} onChange={set('reason')} error={err.reason} placeholder="Briefly explain why you need leave" /></Field>
            <div className="md:col-span-2 flex items-center justify-between gap-3 pt-2">
              <p className="text-sm text-slate-500 inline-flex items-center gap-2"><Info className="h-4 w-4" />{days ? <><b className="text-slate-800">{days}</b> working day(s) (weekends excluded)</> : 'Weekends are not counted.'}</p>
              <button className="btn-primary" disabled={busy}>{busy ? <Spinner /> : <CalendarPlus className="h-4 w-4" />}Submit request</button>
            </div>
          </form>
        </Card>
        <Card><CardHeader title="Available balance" subtitle="Deducted only after approval" />
          <div className="px-5 pb-5 space-y-4">{['casual', 'sick', 'earned'].map((k) => <div key={k}><div className="flex justify-between text-sm mb-1.5"><span className="capitalize text-slate-600">{k}</span><b>{data?.balance?.[k] ?? '–'} days</b></div><Progress value={((data?.balance?.[k] || 0) / ({ casual: 12, sick: 10, earned: 15 }[k])) * 100} /></div>)}
            {data && Object.values(data.pending).some(Boolean) && <p className="text-xs text-amber-600">Pending requests: {Object.entries(data.pending).filter(([, v]) => v).map(([k, v]) => `${v} ${k}`).join(', ')} day(s).</p>}</div></Card>
      </div>
    </div>
  );
}

export function LeaveHistory() {
  const [status, setStatus] = useState('');
  const { data, loading, error, reload } = useLeaves(status);
  const [cancel, setCancel] = useState(null);
  const [view, setView] = useState(null);
  const [busy, setBusy] = useState(false);
  const todayStr = todayISO();
  const canCancel = (l) => l.status === 'Pending' || (l.status === 'Approved' && l.startDate > todayStr);
  const doCancel = async () => {
    setBusy(true);
    try { await put(`/leaves/${cancel._id}/cancel`); toast.success('Leave request cancelled'); setCancel(null); reload(); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-4">
      <PageHeader title="My leave history" subtitle="Track every request and its approval status." actions={<Link to="/leave/apply" className="btn-primary"><CalendarPlus className="h-4 w-4" />Apply for leave</Link>} />
      <Tabs value={status} onChange={setStatus} tabs={[{ value: '', label: 'All' }, { value: 'Pending', label: 'Pending' }, { value: 'Approved', label: 'Approved' }, { value: 'Rejected', label: 'Rejected' }, { value: 'Cancelled', label: 'Cancelled' }]} />
      <Card>
        <DataTable rows={data?.data} loading={loading} error={error} onRetry={reload} onRowClick={setView} empty={<EmptyState title="No leave requests" text="Requests you submit will be listed here." action={<Link to="/leave/apply" className="btn-primary">Apply for leave</Link>} />}
          columns={[
            { header: 'Type', render: (l) => <b className="font-medium text-slate-900">{l.leaveType}</b> }, { header: 'Period', render: (l) => `${fdate(l.startDate)} – ${fdate(l.endDate)}` },
            { header: 'Days', render: (l) => l.days }, { header: 'Reason', render: (l) => <span className="line-clamp-1 max-w-[220px] block">{l.reason}</span> },
            { header: 'Status', render: (l) => <Badge>{l.status}</Badge> }, { header: 'Reviewer remarks', render: (l) => l.remarks || '—' },
            { header: '', render: (l) => canCancel(l) && <button className="btn-secondary btn-sm" onClick={(e) => { e.stopPropagation(); setCancel(l); }}>Cancel</button> },
          ]} />
      </Card>
      <ConfirmDialog open={!!cancel} onClose={() => setCancel(null)} onConfirm={doCancel} loading={busy} danger title="Cancel this leave request?" confirmText="Cancel request"
        message={cancel?.status === 'Approved' ? 'This leave is already approved. Cancelling restores your leave balance.' : 'Your manager will no longer see this request.'} />
      <HistoryModal leave={view} onClose={() => setView(null)} />
    </div>
  );
}

export function HistoryModal({ leave, onClose }) {
  return (
    <Modal open={!!leave} onClose={onClose} title="Request details" subtitle={leave && `${leave.leaveType} leave · ${fdate(leave.startDate)} – ${fdate(leave.endDate)} (${leave.days}d)`} footer={<button className="btn-secondary" onClick={onClose}>Close</button>}>
      {leave && <div className="space-y-4"><p className="text-sm text-slate-600"><b className="text-slate-800">Reason:</b> {leave.reason}</p>
        <div><p className="text-xs font-medium text-slate-500 mb-2">Audit trail</p><ol className="space-y-3 border-l-2 border-slate-100 ml-1.5">{leave.history.map((h, i) => <li key={i} className="pl-4 relative"><span className="absolute -left-[7px] top-1 h-3 w-3 rounded-full bg-brand-500 ring-4 ring-white" /><p className="text-sm font-medium text-slate-800">{h.action}</p><p className="text-xs text-slate-500">{fdatetime(h.at)}{h.remarks ? ` · ${h.remarks}` : ''}</p></li>)}</ol></div></div>}
    </Modal>
  );
}

export function LeaveBalance() {
  const { data, loading, error, reload } = useLeaves();
  const types = [['casual', 'Casual leave', '#4F46E5'], ['sick', 'Sick leave', '#10B981'], ['earned', 'Earned leave', '#8B5CF6']];
  return (
    <div className="space-y-6">
      <PageHeader title="My leave balance" subtitle="Balances are updated only when a request is approved or an approved leave is cancelled." actions={<Link to="/leave/apply" className="btn-primary"><CalendarPlus className="h-4 w-4" />Apply for leave</Link>} />
      {error ? <Card><EmptyState title="Couldn't load balance" text={error} action={<button className="btn-secondary" onClick={reload}>Retry</button>} /></Card> : (
        <div className="grid gap-4 md:grid-cols-3">
          {types.map(([k, l, c]) => {
            const avail = data?.balance[k]; const used = data?.used[k] || 0; const pend = data?.pending[k] || 0;
            return (<Card key={k} className="p-5"><p className="text-sm text-slate-500">{l}</p><p className="text-4xl font-semibold text-slate-900 mt-2 tracking-tight">{loading ? '–' : avail}<span className="text-base font-normal text-slate-400 ml-1">days left</span></p>
              <div className="mt-4"><Progress value={loading ? 0 : (avail / (avail + used || 1)) * 100} color={c} /></div>
              <div className="flex justify-between text-xs text-slate-500 mt-3"><span>Used this year: <b className="text-slate-800">{used}</b></span><span>Pending: <b className="text-slate-800">{pend}</b></span></div></Card>);
          })}
        </div>)}
      <StatCard label="Total leave days available" value={data ? Object.values(data.balance).reduce((a, b) => a + b, 0) : '–'} tone="indigo" />
    </div>
  );
}
