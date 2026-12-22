import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { BadgeCheck, FileText, Pencil, Play, Wallet } from 'lucide-react';
import useFetch, { useDebounce } from '../../hooks/useFetch';
import { errMsg, get, post, put } from '../../services/api';
import { Avatar, Badge, Card, ConfirmDialog, EmptyState, Field, Input, Modal, PageHeader, Pagination, SearchInput, Select, Spinner, StatCard } from '../../components/ui';
import DataTable from '../../components/DataTable';
import { compactInr, inr2, MONTHS } from '../../utils/format';

export default function PayrollManagement() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [status, setStatus] = useState('');
  const [department, setDepartment] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const q = useDebounce(search);
  const depts = useFetch(() => get('/departments'));
  const { data, loading, error, reload } = useFetch(() => get('/payroll', { month, year, status, department, search: q, page, limit: 10 }), [month, year, status, department, q, page]);
  const [gen, setGen] = useState(false);
  const [edit, setEdit] = useState(null);
  const [pay, setPay] = useState(null);
  const [busy, setBusy] = useState(false);
  const t = data?.totals;
  const reset = (fn) => (e) => { fn(e.target.value); setPage(1); };

  const generate = async () => {
    setBusy(true);
    try {
      const r = await post('/payroll/generate', { month, year });
      toast.success(r.message);
      if (r.data.skipped.length) toast.info(`${r.data.skipped.length} skipped (already generated or no salary defined)`);
      setGen(false); reload();
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  const markPaid = async () => {
    setBusy(true);
    try { await put(`/payroll/${pay._id}`, { status: 'Paid' }); toast.success('Marked as paid'); setPay(null); reload(); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Payroll" subtitle="Generate monthly payroll from each employee's salary structure."
        actions={<><Select className="w-36" value={month} onChange={reset((v) => setMonth(+v))}>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</Select>
          <Select className="w-24" value={year} onChange={reset((v) => setYear(+v))}>{[0, 1, 2].map((i) => <option key={i}>{now.getFullYear() - i}</option>)}</Select>
          <button className="btn-primary" onClick={() => setGen(true)}><Play className="h-4 w-4" />Generate payroll</button></>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Records" value={t?.count ?? '–'} icon={FileText} sub={`${MONTHS[month - 1]} ${year}`} />
        <StatCard label="Gross payroll" value={t ? compactInr(t.gross) : '–'} icon={Wallet} tone="violet" />
        <StatCard label="Net payroll" value={t ? compactInr(t.net) : '–'} tone="indigo" />
        <StatCard label="Paid / pending" value={t ? `${t.paidCount} / ${t.pendingCount}` : '–'} icon={BadgeCheck} tone="green" sub={t ? `${compactInr(t.pendingAmount)} pending` : ''} />
      </div>
      <Card>
        <div className="p-4 flex flex-col md:flex-row gap-3 border-b border-slate-100">
          <SearchInput className="md:flex-1" value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search employee" />
          <Select className="md:w-52" value={department} onChange={reset(setDepartment)}><option value="">All departments</option>{depts.data?.data.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}</Select>
          <Select className="md:w-40" value={status} onChange={reset(setStatus)}><option value="">All statuses</option><option>Pending</option><option>Paid</option></Select>
        </div>
        <DataTable rows={data?.data} loading={loading} error={error} onRetry={reload} empty={<EmptyState icon={Wallet} title={`No payroll for ${MONTHS[month - 1]} ${year}`} text="Generate payroll to create salary records for all active employees." action={<button className="btn-primary" onClick={() => setGen(true)}>Generate payroll</button>} />}
          columns={[
            { header: 'Employee', render: (p) => <div className="flex items-center gap-3"><Avatar name={p.employee?.user?.name} size="sm" /><div><p className="font-medium text-slate-900">{p.employee?.user?.name}</p><p className="text-xs text-slate-500">{p.employee?.employeeId} · {p.employee?.department?.name || '—'}</p></div></div> },
            { header: 'Period', render: (p) => `${MONTHS[p.month - 1].slice(0, 3)} ${p.year}` }, { header: 'Gross', render: (p) => inr2(p.gross) },
            { header: 'Deductions', render: (p) => inr2(p.deductions) }, { header: 'Net salary', render: (p) => <b className="text-slate-900">{inr2(p.net)}</b> }, { header: 'Status', render: (p) => <Badge>{p.status}</Badge> },
            { header: '', headClass: 'text-right', className: 'text-right', render: (p) => (
              <div className="flex justify-end gap-1">
                <Link to={`/salary-slip/${p._id}`} className="btn-ghost btn-sm" title="Salary slip"><FileText className="h-4 w-4" /></Link>
                {p.status === 'Pending' && <><button className="btn-ghost btn-sm" title="Edit amounts" onClick={() => setEdit(p)}><Pencil className="h-4 w-4" /></button><button className="btn-ghost btn-sm text-emerald-600 hover:bg-emerald-50" title="Mark as paid" onClick={() => setPay(p)}><BadgeCheck className="h-4 w-4" /></button></>}
              </div>) },
          ]} />
        <Pagination pagination={data?.pagination} onChange={setPage} />
      </Card>
      <ConfirmDialog open={gen} onClose={() => setGen(false)} onConfirm={generate} loading={busy} title={`Generate payroll for ${MONTHS[month - 1]} ${year}?`} confirmText="Generate"
        message="Salary records are created for every active employee using their salary structure. Employees who already have a record for this month are skipped, and each employee is notified." />
      <ConfirmDialog open={!!pay} onClose={() => setPay(null)} onConfirm={markPaid} loading={busy} title="Mark salary as paid?" confirmText="Mark as paid" message={pay && <>{pay.employee?.user?.name} · net {inr2(pay.net)}. Paid records are locked and can no longer be edited.</>} />
      {edit && <EditPayroll p={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); reload(); }} />}
    </div>
  );
}

function EditPayroll({ p, onClose, onSaved }) {
  const [f, setF] = useState({ basic: p.basic, hra: p.hra, allowances: p.allowances, bonus: p.bonus, deductions: p.deductions, remarks: p.remarks || '' });
  const [busy, setBusy] = useState(false);
  const n = (k) => Number(f[k]) || 0;
  const gross = n('basic') + n('hra') + n('allowances') + n('bonus');
  const save = async () => {
    if (['basic', 'hra', 'allowances', 'bonus', 'deductions'].some((k) => n(k) < 0)) return toast.error('Amounts cannot be negative');
    if (n('deductions') > gross) return toast.error('Deductions cannot exceed gross salary');
    setBusy(true);
    try { await put(`/payroll/${p._id}`, { ...f, basic: n('basic'), hra: n('hra'), allowances: n('allowances'), bonus: n('bonus'), deductions: n('deductions') }); toast.success('Payroll updated'); onSaved(); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} title="Edit payroll" subtitle={`${p.employee?.user?.name} · ${MONTHS[p.month - 1]} ${p.year}`} footer={<><button className="btn-secondary" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save} disabled={busy}>{busy && <Spinner />}Save</button></>}>
      <div className="grid grid-cols-2 gap-4">
        {[['basic', 'Basic salary'], ['hra', 'HRA'], ['allowances', 'Other allowances'], ['bonus', 'Bonus'], ['deductions', 'Deductions']].map(([k, l]) => <Field key={k} label={l}><Input type="number" min="0" step="0.01" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field>)}
        <div className="rounded-xl bg-brand-50 p-3.5"><p className="text-xs text-brand-700">Net salary</p><p className="font-semibold mt-0.5">{inr2(gross - n('deductions'))}</p></div>
        <Field label="Remarks" className="col-span-2"><Input value={f.remarks} maxLength={200} onChange={(e) => setF({ ...f, remarks: e.target.value })} /></Field>
      </div>
    </Modal>
  );
}
