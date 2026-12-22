import { useState } from 'react';
import { toast } from 'react-toastify';
import { KeyRound, ShieldCheck } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { errMsg, get, put } from '../../services/api';
import { Badge, Card, CardHeader, Field, Input, PageHeader, Spinner } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABEL } from '../../utils/nav';

export default function Settings() {
  const { user } = useAuth();
  const cfg = useFetch(() => (user.role === 'ADMIN' ? get('/settings') : Promise.resolve(null)));
  const [f, setF] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [err, setErr] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!f.currentPassword) er.currentPassword = 'Enter your current password';
    if (f.newPassword.length < 8 || !/[A-Za-z]/.test(f.newPassword) || !/\d/.test(f.newPassword)) er.newPassword = 'Min 8 characters with a letter and a number';
    if (f.confirm !== f.newPassword) er.confirm = 'Passwords do not match';
    setErr(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try { await put('/auth/change-password', { currentPassword: f.currentPassword, newPassword: f.newPassword }); toast.success('Password updated'); setF({ currentPassword: '', newPassword: '', confirm: '' }); } catch (x) { toast.error(errMsg(x)); } finally { setBusy(false); }
  };
  const c = cfg.data?.data;
  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader title="Settings" subtitle="Manage your account security." />
      <Card><CardHeader title="Account" />
        <div className="px-5 pb-5 grid sm:grid-cols-3 gap-4 text-sm">{[['Name', user.name], ['Email', user.email]].map(([k, v]) => <div key={k}><p className="text-xs text-slate-500">{k}</p><p className="font-medium text-slate-900">{v}</p></div>)}<div><p className="text-xs text-slate-500">Role</p><Badge>{user.role}</Badge> <span className="text-xs text-slate-500 ml-1">{ROLE_LABEL[user.role]}</span></div></div></Card>
      <Card><CardHeader title="Change password" subtitle="Use a strong password you don't use elsewhere." />
        <form onSubmit={submit} noValidate className="px-5 pb-5 grid gap-4 md:grid-cols-3">
          <Field label="Current password" error={err.currentPassword}><Input type="password" autoComplete="current-password" value={f.currentPassword} onChange={set('currentPassword')} error={err.currentPassword} /></Field>
          <Field label="New password" error={err.newPassword}><Input type="password" autoComplete="new-password" value={f.newPassword} onChange={set('newPassword')} error={err.newPassword} /></Field>
          <Field label="Confirm new password" error={err.confirm}><Input type="password" autoComplete="new-password" value={f.confirm} onChange={set('confirm')} error={err.confirm} /></Field>
          <div className="md:col-span-3"><button className="btn-primary" disabled={busy}>{busy ? <Spinner /> : <KeyRound className="h-4 w-4" />}Update password</button></div>
        </form></Card>
      {user.role === 'ADMIN' && c && (
        <Card><CardHeader title="System configuration" subtitle="Read-only. Change these in the server's environment variables." />
          <div className="px-5 pb-5 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[['Timezone', c.timezone], ['Office start', c.officeStart], ['Late grace (min)', c.lateGraceMinutes], ['Half-day below (hrs)', c.halfDayHours], ['Public registration', c.allowPublicRegistration ? 'Enabled' : 'Disabled'], ['Past-date leave', c.allowPastLeave ? 'Allowed' : 'Not allowed'],
              ['Default casual / sick / earned', `${c.defaultLeaveBalance.casual} / ${c.defaultLeaveBalance.sick} / ${c.defaultLeaveBalance.earned}`]].map(([k, v]) => <div key={k} className="rounded-xl bg-slate-50 p-3.5"><p className="text-xs text-slate-500 inline-flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5" />{k}</p><p className="font-medium text-slate-900 mt-0.5">{v}</p></div>)}
          </div></Card>)}
    </div>
  );
}
