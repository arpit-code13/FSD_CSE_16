import { useState } from 'react';
import { toast } from 'react-toastify';
import { Building2, Pencil, Plus, Trash2, Users } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { del, errMsg, get, post, put } from '../../services/api';
import { Avatar, Badge, Card, ConfirmDialog, EmptyState, ErrorState, Field, Input, Modal, PageHeader, Select, Skeleton, Spinner, Textarea } from '../../components/ui';

export default function Departments() {
  const { data, loading, error, reload } = useFetch(() => get('/departments'));
  const mgrs = useFetch(() => get('/employees/managers'));
  const [form, setForm] = useState(null); // null | {…dept}
  const [delTarget, setDelTarget] = useState(null);
  const [view, setView] = useState(null);

  return (
    <>
      <PageHeader title="Departments" subtitle="Organise teams and assign department heads." actions={<button className="btn-primary" onClick={() => setForm({ name: '', description: '', manager: '', status: 'Active' })}><Plus className="h-4 w-4" />New department</button>} />
      {error ? <Card><ErrorState message={error} onRetry={reload} /></Card>
        : loading ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-44 rounded-2xl" />)}</div>
        : data.data.length === 0 ? <Card><EmptyState icon={Building2} title="No departments yet" text="Create a department to start grouping employees." action={<button className="btn-primary" onClick={() => setForm({ name: '', description: '', manager: '', status: 'Active' })}>New department</button>} /></Card>
        : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {data.data.map((d) => (
            <Card key={d._id} className="p-5 flex flex-col">
              <div className="flex items-start justify-between gap-2"><div className="h-10 w-10 rounded-xl bg-brand-50 text-brand-600 grid place-items-center"><Building2 className="h-5 w-5" /></div><Badge>{d.status}</Badge></div>
              <h3 className="font-semibold text-slate-900 mt-3">{d.name}</h3>
              <p className="text-sm text-slate-500 mt-1 line-clamp-2 min-h-[40px]">{d.description || 'No description'}</p>
              <div className="flex items-center gap-2 mt-4 text-sm"><Avatar name={d.manager?.user?.name || '?'} size="sm" /><div><p className="text-xs text-slate-500">Department head</p><p className="font-medium text-slate-800">{d.manager?.user?.name || 'Not assigned'}</p></div></div>
              <div className="flex items-center justify-between mt-5 pt-4 border-t border-slate-100">
                <button className="inline-flex items-center gap-1.5 text-sm text-brand-600 font-medium" onClick={() => setView(d)}><Users className="h-4 w-4" />{d.employeeCount} employee{d.employeeCount === 1 ? '' : 's'}</button>
                <div className="flex gap-1"><button className="btn-ghost btn-sm" title="Edit" onClick={() => setForm({ ...d, manager: d.manager?._id || '' })}><Pencil className="h-4 w-4" /></button><button className="btn-ghost btn-sm text-red-600 hover:bg-red-50" title="Delete" onClick={() => setDelTarget(d)}><Trash2 className="h-4 w-4" /></button></div>
              </div>
            </Card>))}
        </div>}
      {form && <DeptForm initial={form} managers={mgrs.data?.data || []} onClose={() => setForm(null)} onSaved={() => { setForm(null); reload(); }} />}
      {delTarget && <DeleteDept dept={delTarget} others={data.data.filter((d) => d._id !== delTarget._id)} onClose={() => setDelTarget(null)} onDone={() => { setDelTarget(null); reload(); }} />}
      {view && <ViewEmployees dept={view} onClose={() => setView(null)} />}
    </>
  );
}

function DeptForm({ initial, managers, onClose, onSaved }) {
  const [f, setF] = useState(initial);
  const [err, setErr] = useState({});
  const [busy, setBusy] = useState(false);
  const edit = !!initial._id;
  const save = async () => {
    const er = {};
    if (f.name.trim().length < 2) er.name = 'Department name must be at least 2 characters';
    setErr(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      const body = { name: f.name.trim(), description: f.description, manager: f.manager || null, status: f.status };
      edit ? await put(`/departments/${f._id}`, body) : await post('/departments', { ...body, manager: f.manager || undefined });
      toast.success(edit ? 'Department updated' : 'Department created'); onSaved();
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} title={edit ? 'Edit department' : 'New department'} footer={<><button className="btn-secondary" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save} disabled={busy}>{busy && <Spinner />}{edit ? 'Save changes' : 'Create department'}</button></>}>
      <div className="space-y-4">
        <Field label="Name" required error={err.name}><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} error={err.name} /></Field>
        <Field label="Description"><Textarea value={f.description} maxLength={300} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Department head"><Select value={f.manager} onChange={(e) => setF({ ...f, manager: e.target.value })}><option value="">Not assigned</option>{managers.map((m) => <option key={m._id} value={m._id}>{m.name}</option>)}</Select></Field>
          <Field label="Status"><Select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}><option>Active</option><option>Inactive</option></Select></Field>
        </div>
      </div>
    </Modal>
  );
}

function DeleteDept({ dept, others, onClose, onDone }) {
  const [target, setTarget] = useState('');
  const [busy, setBusy] = useState(false);
  const has = dept.employeeCount > 0;
  const run = async () => {
    if (has && !target) return toast.error('Choose a department to move the employees to');
    setBusy(true);
    try { const r = await del(`/departments/${dept._id}`, has ? { reassignTo: target } : undefined); toast.success(r.message); onDone(); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <ConfirmDialog open onClose={onClose} onConfirm={run} loading={busy} danger title={`Delete ${dept.name}?`} confirmText="Delete department"
      message={has ? <>This department has <b>{dept.employeeCount}</b> employee(s). Move them to another department to continue.</> : 'This department has no employees. This action cannot be undone.'}>
      {has && <Select className="mt-3" value={target} onChange={(e) => setTarget(e.target.value)}><option value="">Move employees to…</option>{others.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}</Select>}
    </ConfirmDialog>
  );
}

function ViewEmployees({ dept, onClose }) {
  const { data, loading, error } = useFetch(() => get(`/departments/${dept._id}`));
  return (
    <Modal open onClose={onClose} title={dept.name} subtitle="Employees in this department" footer={<button className="btn-secondary" onClick={onClose}>Close</button>}>
      {loading ? <Skeleton className="h-32" /> : error ? <ErrorState message={error} /> : data.data.employees.length === 0 ? <EmptyState title="No employees" /> :
        <div className="divide-y divide-slate-100">{data.data.employees.map((e) => <div key={e._id} className="py-3 flex items-center gap-3"><Avatar name={e.user?.name} size="sm" /><div className="flex-1 min-w-0"><p className="text-sm font-medium truncate">{e.user?.name}</p><p className="text-xs text-slate-500">{e.designation} · {e.employeeId}</p></div><Badge>{e.status}</Badge></div>)}</div>}
    </Modal>
  );
}
