import { useState } from 'react';
import { toast } from 'react-toastify';
import { Check, X, CalendarDays } from 'lucide-react';
import useFetch, { useDebounce } from '../../hooks/useFetch';
import { errMsg, get, put } from '../../services/api';
import { Avatar, Badge, Card, EmptyState, Field, Modal, PageHeader, Pagination, SearchInput, Select, Spinner, StatCard, Tabs, Textarea } from '../../components/ui';
import DataTable from '../../components/DataTable';
import { HistoryModal } from './MyLeaves';
import { fdate } from '../../utils/format';
import { Donut } from '../../components/charts';

// Admin: all requests. Manager (team): leave approvals for direct reports. Server enforces scope + self-approval ban.
export default function LeaveManagement({ team }) {
  const [status, setStatus] = useState('Pending');
  const [leaveType, setLeaveType] = useState('');
  const [department, setDepartment] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const q = useDebounce(search);
  const stats = useFetch(() => get('/leaves/stats'));
  const depts = useFetch(() => (team ? Promise.resolve(null) : get('/departments')));
  const { data, loading, error, reload } = useFetch(() => get('/leaves', { status, leaveType, department, search: q, page, limit: 10 }), [status, leaveType, department, q, page]);
  const [decision, setDecision] = useState(null); // { leave, status }
  const [remarks, setRemarks] = useState('');
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState(null);
  const st = stats.data?.data;

  const open = (leave, s) => { setDecision({ leave, status: s }); setRemarks(''); };
  const submit = async () => {
    if (decision.status === 'Rejected' && remarks.trim().length < 3) return toast.error('Please provide remarks for the rejection');
    setBusy(true);
    try { await put(`/leaves/${decision.leave._id}/status`, { status: decision.status, remarks: remarks.trim() }); toast.success(`Leave ${decision.status.toLowerCase()}`); setDecision(null); reload(); stats.reload(); }
    catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-6">
      <PageHeader title={team ? 'Leave approvals' : 'Leave management'} subtitle={team ? 'Review leave requests from your team.' : 'Review, approve or reject leave requests across the organisation.'} />
      <div className="grid gap-4 sm:grid-cols-3 xl:grid-cols-4">
        <StatCard label="Pending" value={st?.status.Pending ?? '–'} tone="amber" icon={CalendarDays} />
        <StatCard label="Approved" value={st?.status.Approved ?? '–'} tone="green" />
        <StatCard label="Rejected" value={st?.status.Rejected ?? '–'} tone="red" />
        <Card className="p-3 hidden xl:block">{st?.byType.length ? <Donut height={110} data={st.byType} centerLabel="days" /> : <p className="text-xs text-slate-400 text-center py-8">No approved leave this year</p>}</Card>
      </div>
      <Tabs value={status} onChange={(v) => { setStatus(v); setPage(1); }} tabs={[{ value: 'Pending', label: 'Pending', count: st?.status.Pending }, { value: 'Approved', label: 'Approved' }, { value: 'Rejected', label: 'Rejected' }, { value: 'Cancelled', label: 'Cancelled' }, { value: '', label: 'All' }]} />
      <Card>
        <div className="p-4 flex flex-col md:flex-row gap-3 border-b border-slate-100">
          <SearchInput className="md:flex-1" value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search employee" />
          <Select className="md:w-40" value={leaveType} onChange={(e) => { setLeaveType(e.target.value); setPage(1); }}><option value="">All types</option>{['Casual', 'Sick', 'Earned'].map((t) => <option key={t}>{t}</option>)}</Select>
          {!team && <Select className="md:w-52" value={department} onChange={(e) => { setDepartment(e.target.value); setPage(1); }}><option value="">All departments</option>{depts.data?.data.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}</Select>}
        </div>
        <DataTable rows={data?.data} loading={loading} error={error} onRetry={reload} onRowClick={setView} empty={<EmptyState icon={CalendarDays} title="No leave requests" text="Nothing matches the current filters." />}
          columns={[
            { header: 'Employee', render: (l) => <div className="flex items-center gap-3"><Avatar name={l.employee?.user?.name} size="sm" /><div><p className="font-medium text-slate-900">{l.employee?.user?.name}</p><p className="text-xs text-slate-500">{l.employee?.department?.name || '—'}</p></div></div> },
            { header: 'Type', render: (l) => l.leaveType }, { header: 'Period', render: (l) => `${fdate(l.startDate)} – ${fdate(l.endDate)}` }, { header: 'Days', render: (l) => l.days },
            { header: 'Reason', render: (l) => <span className="line-clamp-1 max-w-[200px] block">{l.reason}</span> }, { header: 'Status', render: (l) => <Badge>{l.status}</Badge> },
            { header: 'Actions', render: (l) => l.status === 'Pending' && <div className="flex gap-2" onClick={(e) => e.stopPropagation()}><button className="btn-success btn-sm" onClick={() => open(l, 'Approved')}><Check className="h-3.5 w-3.5" />Approve</button><button className="btn-secondary btn-sm text-red-600" onClick={() => open(l, 'Rejected')}><X className="h-3.5 w-3.5" />Reject</button></div> },
          ]} />
        <Pagination pagination={data?.pagination} onChange={setPage} />
      </Card>
      <Modal open={!!decision} onClose={() => setDecision(null)} size="sm" title={decision?.status === 'Approved' ? 'Approve leave request' : 'Reject leave request'}
        subtitle={decision && `${decision.leave.employee?.user?.name} · ${decision.leave.leaveType} · ${decision.leave.days} day(s)`}
        footer={<><button className="btn-secondary" onClick={() => setDecision(null)}>Cancel</button><button className={decision?.status === 'Approved' ? 'btn-success' : 'btn-danger'} onClick={submit} disabled={busy}>{busy && <Spinner />}{decision?.status === 'Approved' ? 'Approve' : 'Reject'}</button></>}>
        <Field label={decision?.status === 'Rejected' ? 'Rejection remarks (required)' : 'Remarks (optional)'}><Textarea value={remarks} onChange={(e) => setRemarks(e.target.value)} maxLength={300} placeholder={decision?.status === 'Rejected' ? 'Explain why this request is rejected' : 'Add a note for the employee'} /></Field>
      </Modal>
      <HistoryModal leave={view} onClose={() => setView(null)} />
    </div>
  );
}
