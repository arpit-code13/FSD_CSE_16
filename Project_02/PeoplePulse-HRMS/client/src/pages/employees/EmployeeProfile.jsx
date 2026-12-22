import { Link, useNavigate, useParams } from 'react-router-dom';
import { useState } from 'react';
import { toast } from 'react-toastify';
import { ArrowLeft, Building2, Calendar, Mail, MapPin, Pencil, Phone, UserCog } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { errMsg, get, put } from '../../services/api';
import { Avatar, Badge, Card, CardHeader, ErrorState, Field, Input, Modal, PageSkeleton, Progress, Select, Spinner, Textarea } from '../../components/ui';
import { fdate, inr2 } from '../../utils/format';
import { useAuth } from '../../context/AuthContext';
import DataTable from '../../components/DataTable';

// Used for: admin viewing any employee (/employees/:id), manager viewing a team member (/team/:id), and "My profile" (me).
export default function EmployeeProfile({ me, team }) {
  const { id } = useParams();
  const nav = useNavigate();
  const { user, refresh } = useAuth();
  const [editing, setEditing] = useState(false);
  const { data, loading, error, reload } = useFetch(() => get(me ? '/employees/me' : `/employees/${id}`), [id, me]);
  const e = data?.data;
  const leaves = useFetch(() => (!me && e ? get('/leaves', { employee: e._id, limit: 5 }) : Promise.resolve(null)), [e?._id, me]);

  if (loading) return <PageSkeleton />;
  if (error) return <Card><ErrorState message={error} onRetry={reload} /></Card>;
  const isAdmin = user.role === 'ADMIN' && !me;
  const info = [[Mail, 'Email', e.user?.email], [Phone, 'Phone', e.phone || '—'], [Building2, 'Department', e.department?.name || 'Unassigned'], [UserCog, 'Reports to', e.manager?.user?.name || '—'], [Calendar, 'Joined', fdate(e.joiningDate)], [MapPin, 'Address', e.address || '—']];

  return (
    <div className="space-y-6">
      {!me && <button onClick={() => nav(-1)} className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800"><ArrowLeft className="h-4 w-4" />Back</button>}
      <Card className="overflow-hidden">
        <div className="h-24 bg-gradient-to-r from-navy-800 via-navy-700 to-brand-600" />
        <div className="px-6 pb-6 -mt-10 flex flex-col sm:flex-row sm:items-end gap-4">
          <div className="ring-4 ring-white rounded-full"><Avatar name={e.user?.name} src={e.avatar} size="xl" /></div>
          <div className="flex-1 min-w-0 pb-1"><h1 className="text-xl font-semibold text-slate-900">{e.user?.name}</h1><p className="text-sm text-slate-500">{e.designation} · {e.employeeId}</p><div className="flex gap-2 mt-2"><Badge>{e.status}</Badge><Badge>{e.user?.role}</Badge></div></div>
          {isAdmin && <Link to={`/employees/${e._id}/edit`} className="btn-primary"><Pencil className="h-4 w-4" />Edit employee</Link>}
          {me && <button className="btn-secondary" onClick={() => setEditing(true)}><Pencil className="h-4 w-4" />Edit my details</button>}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2"><CardHeader title="Profile information" />
          <dl className="px-5 pb-5 grid sm:grid-cols-2 gap-x-8 gap-y-4">
            {info.map(([I, k, v]) => <div key={k} className="flex gap-3"><div className="h-9 w-9 rounded-xl bg-slate-100 text-slate-500 grid place-items-center shrink-0"><I className="h-4 w-4" /></div><div className="min-w-0"><dt className="text-xs text-slate-500">{k}</dt><dd className="text-sm font-medium text-slate-900 break-words">{v}</dd></div></div>)}
          </dl></Card>
        <Card><CardHeader title="Leave balance" />
          <div className="px-5 pb-5 space-y-4">{[['Casual', e.leaveBalance?.casual, 12, '#4F46E5'], ['Sick', e.leaveBalance?.sick, 10, '#10B981'], ['Earned', e.leaveBalance?.earned, 15, '#8B5CF6']].map(([l, v, m, c]) => <div key={l}><div className="flex justify-between text-sm mb-1.5"><span className="text-slate-600">{l}</span><b>{v} days</b></div><Progress value={(v / m) * 100} color={c} /></div>)}</div></Card>
      </div>

      {e.salary && (
        <Card><CardHeader title="Salary structure" subtitle="Monthly, visible to HR and the employee only" />
          <div className="px-5 pb-5 grid grid-cols-2 md:grid-cols-6 gap-3">
            {[['Basic', e.salary.basic], ['HRA', e.salary.hra], ['Allowances', e.salary.allowances], ['Bonus', e.salary.bonus], ['Deductions', e.salary.deductions]].map(([k, v]) => <div key={k} className="rounded-xl bg-slate-50 p-3.5"><p className="text-xs text-slate-500">{k}</p><p className="font-semibold text-slate-900 mt-0.5">{inr2(v)}</p></div>)}
            <div className="rounded-xl bg-brand-50 p-3.5"><p className="text-xs text-brand-700">Net monthly</p><p className="font-semibold text-slate-900 mt-0.5">{inr2(e.salary.basic + e.salary.hra + e.salary.allowances + e.salary.bonus - e.salary.deductions)}</p></div>
          </div></Card>
      )}

      {!me && leaves.data && (
        <Card><CardHeader title="Recent leave requests" />
          <DataTable rows={leaves.data.data} loading={false} columns={[
            { header: 'Type', render: (l) => l.leaveType }, { header: 'Period', render: (l) => `${fdate(l.startDate)} – ${fdate(l.endDate)}` },
            { header: 'Days', render: (l) => l.days }, { header: 'Status', render: (l) => <Badge>{l.status}</Badge> }]} /></Card>
      )}
      {me && <EditMe open={editing} onClose={() => setEditing(false)} e={e} onSaved={() => { setEditing(false); reload(); refresh(); }} />}
      {team && null}
    </div>
  );
}

function EditMe({ open, onClose, e, onSaved }) {
  const [f, setF] = useState({ name: e.user?.name || '', phone: e.phone || '', gender: e.gender || '', address: e.address || '', avatar: e.avatar || '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (ev) => setF({ ...f, [k]: ev.target.value });
  const save = async () => {
    if (f.name.trim().length < 2) return toast.error('Enter your name');
    if (f.phone && !/^[0-9+\-\s()]{7,15}$/.test(f.phone)) return toast.error('Enter a valid phone number');
    if (f.avatar && !/^https?:\/\//.test(f.avatar)) return toast.error('Picture must be a full URL starting with http(s)://');
    setBusy(true);
    try { await put('/employees/me', f); toast.success('Profile updated'); onSaved(); } catch (er) { toast.error(errMsg(er)); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} onClose={onClose} title="Edit my details" subtitle="Job and salary details are managed by HR."
      footer={<><button className="btn-secondary" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={save} disabled={busy}>{busy && <Spinner />}Save changes</button></>}>
      <div className="grid gap-4">
        <Field label="Full name"><Input value={f.name} onChange={set('name')} /></Field>
        <div className="grid grid-cols-2 gap-4"><Field label="Phone"><Input value={f.phone} onChange={set('phone')} /></Field><Field label="Gender"><Select value={f.gender} onChange={set('gender')}><option value="">Prefer not to say</option><option>Male</option><option>Female</option><option>Other</option></Select></Field></div>
        <Field label="Profile picture URL"><Input value={f.avatar} onChange={set('avatar')} placeholder="https://…" /></Field>
        <Field label="Address"><Textarea value={f.address} onChange={set('address')} maxLength={300} /></Field>
      </div>
    </Modal>
  );
}
