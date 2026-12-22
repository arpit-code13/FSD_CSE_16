import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ArrowLeft } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { errMsg, get, post, put } from '../../services/api';
import { Card, CardHeader, ErrorState, Field, Input, PageHeader, Select, Skeleton, Spinner, Textarea } from '../../components/ui';
import { inr2 } from '../../utils/format';

const EMPTY = { name: '', email: '', password: '', role: 'EMPLOYEE', phone: '', gender: '', address: '', avatar: '', department: '', designation: '', manager: '', joiningDate: new Date().toISOString().slice(0, 10), status: 'Active', basic: '', hra: '', allowances: '', bonus: '', deductions: '' };
const SAL = ['basic', 'hra', 'allowances', 'bonus', 'deductions'];

export default function EmployeeForm() {
  const { id } = useParams();
  const edit = !!id;
  const nav = useNavigate();
  const [f, setF] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const depts = useFetch(() => get('/departments'));
  const mgrs = useFetch(() => get('/employees/managers'));
  const existing = useFetch(() => (edit ? get(`/employees/${id}`) : Promise.resolve(null)), [id]);

  useEffect(() => {
    const e = existing.data?.data;
    if (!e) return;
    setF({ ...EMPTY, name: e.user?.name || '', email: e.user?.email || '', role: e.user?.role || 'EMPLOYEE', phone: e.phone || '', gender: e.gender || '', address: e.address || '', avatar: e.avatar || '',
      department: e.department?._id || '', designation: e.designation || '', manager: e.manager?._id || '', joiningDate: e.joiningDate?.slice(0, 10) || '', status: e.status,
      ...Object.fromEntries(SAL.map((k) => [k, e.salary?.[k] ?? ''])) });
  }, [existing.data]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const num = (k) => Number(f[k]) || 0;
  const gross = num('basic') + num('hra') + num('allowances') + num('bonus');

  const validate = () => {
    const er = {};
    if (f.name.trim().length < 2) er.name = 'Enter the full name';
    if (!/^\S+@\S+\.\S+$/.test(f.email)) er.email = 'Enter a valid email address';
    if (!edit && (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password))) er.password = 'Min 8 characters with a letter and a number';
    if (edit && f.password && f.password.length < 8) er.password = 'Min 8 characters';
    if (f.phone && !/^[0-9+\-\s()]{7,15}$/.test(f.phone)) er.phone = 'Enter a valid phone number';
    if (f.avatar && !/^https?:\/\//.test(f.avatar)) er.avatar = 'Must be a full image URL starting with http(s)://';
    if (!f.designation.trim()) er.designation = 'Designation is required';
    SAL.forEach((k) => { if (f[k] !== '' && (Number.isNaN(Number(f[k])) || Number(f[k]) < 0)) er[k] = 'Must be 0 or more'; });
    if (num('deductions') > gross) er.deductions = 'Deductions exceed gross salary';
    setErrors(er);
    return !Object.keys(er).length;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (!validate()) { toast.error('Please fix the highlighted fields'); return; }
    const body = { name: f.name.trim(), email: f.email.trim(), role: f.role, phone: f.phone, gender: f.gender, address: f.address, designation: f.designation.trim(), joiningDate: f.joiningDate, status: f.status,
      department: f.department || null, manager: f.manager || null, avatar: f.avatar || undefined, salary: Object.fromEntries(SAL.map((k) => [k, num(k)])) };
    if (f.password) body.password = f.password;
    if (!edit) { body.department = f.department || undefined; body.manager = f.manager || undefined; }
    setBusy(true);
    try {
      const r = edit ? await put(`/employees/${id}`, body) : await post('/employees', body);
      toast.success(edit ? 'Employee updated' : `Employee created (${r.data.employeeId})`);
      nav(`/employees/${r.data._id}`);
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  if (edit && existing.loading) return <div className="space-y-4"><Skeleton className="h-8 w-48" /><Skeleton className="h-96 rounded-2xl" /></div>;
  if (edit && existing.error) return <Card><ErrorState message={existing.error} onRetry={existing.reload} /></Card>;
  const E = (k) => errors[k];

  return (
    <form onSubmit={submit} noValidate>
      <Link to={edit ? `/employees/${id}` : '/employees'} className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 mb-3"><ArrowLeft className="h-4 w-4" />Back</Link>
      <PageHeader title={edit ? 'Edit employee' : 'Add employee'} subtitle={edit ? 'Update profile, job and salary details.' : 'An employee ID is generated automatically.'}
        actions={<><Link to="/employees" className="btn-secondary">Cancel</Link><button className="btn-primary" disabled={busy}>{busy && <Spinner />}{edit ? 'Save changes' : 'Create employee'}</button></>} />
      <div className="space-y-6">
        <Card><CardHeader title="Account" subtitle="Login details and access level" />
          <div className="p-5 pt-2 grid gap-4 md:grid-cols-2">
            <Field label="Full name" required error={E('name')}><Input value={f.name} onChange={set('name')} error={E('name')} /></Field>
            <Field label="Email" required error={E('email')}><Input type="email" value={f.email} onChange={set('email')} error={E('email')} /></Field>
            <Field label={edit ? 'New password' : 'Temporary password'} required={!edit} error={E('password')} hint={edit ? 'Leave blank to keep the current password' : 'The employee can change it after first login'}><Input type="password" autoComplete="new-password" value={f.password} onChange={set('password')} error={E('password')} /></Field>
            <Field label="Role" required><Select value={f.role} onChange={set('role')}><option value="EMPLOYEE">Employee</option><option value="MANAGER">Manager</option><option value="ADMIN">Admin / HR</option></Select></Field>
          </div></Card>
        <Card><CardHeader title="Personal details" />
          <div className="p-5 pt-2 grid gap-4 md:grid-cols-2">
            <Field label="Phone" error={E('phone')}><Input value={f.phone} onChange={set('phone')} error={E('phone')} placeholder="9876543210" /></Field>
            <Field label="Gender"><Select value={f.gender} onChange={set('gender')}><option value="">Prefer not to say</option><option>Male</option><option>Female</option><option>Other</option></Select></Field>
            <Field label="Profile picture URL" error={E('avatar')} hint="Optional. Initials are shown if empty." className="md:col-span-2"><Input value={f.avatar} onChange={set('avatar')} error={E('avatar')} placeholder="https://…" /></Field>
            <Field label="Address" className="md:col-span-2"><Textarea value={f.address} onChange={set('address')} maxLength={300} /></Field>
          </div></Card>
        <Card><CardHeader title="Job details" />
          <div className="p-5 pt-2 grid gap-4 md:grid-cols-2">
            <Field label="Department"><Select value={f.department} onChange={set('department')}><option value="">Unassigned</option>{depts.data?.data.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}</Select></Field>
            <Field label="Designation" required error={E('designation')}><Input value={f.designation} onChange={set('designation')} error={E('designation')} /></Field>
            <Field label="Reports to" hint={edit ? undefined : 'Defaults to the department head if left empty'}><Select value={f.manager} onChange={set('manager')}><option value="">No manager</option>{mgrs.data?.data.filter((m) => m._id !== id).map((m) => <option key={m._id} value={m._id}>{m.name} ({m.employeeId})</option>)}</Select></Field>
            <Field label="Joining date"><Input type="date" value={f.joiningDate} onChange={set('joiningDate')} /></Field>
            <Field label="Employment status"><Select value={f.status} onChange={set('status')}>{['Active', 'Probation', 'Inactive', 'Terminated'].map((s) => <option key={s}>{s}</option>)}</Select></Field>
          </div></Card>
        <Card><CardHeader title="Salary structure" subtitle="Monthly amounts in INR. Used when payroll is generated." />
          <div className="p-5 pt-2 grid gap-4 md:grid-cols-3">
            {[['basic', 'Basic salary'], ['hra', 'HRA'], ['allowances', 'Other allowances'], ['bonus', 'Bonus'], ['deductions', 'Deductions']].map(([k, l]) => <Field key={k} label={l} error={E(k)}><Input type="number" min="0" step="0.01" value={f[k]} onChange={set(k)} error={E(k)} placeholder="0" /></Field>)}
            <div className="rounded-xl bg-brand-50 p-3.5 flex flex-col justify-center"><p className="text-xs text-brand-700">Gross / Net</p><p className="text-sm font-semibold text-slate-900 mt-0.5">{inr2(gross)} / {inr2(gross - num('deductions'))}</p></div>
          </div></Card>
      </div>
    </form>
  );
}
