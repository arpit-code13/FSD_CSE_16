import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import AuthShell from './AuthShell';
import { Field, Input, Spinner } from '../../components/ui';
import { post, errMsg } from '../../services/api';

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return toast.error('Enter a valid email address');
    setBusy(true);
    try { setDone(await post('/auth/forgot-password', { email: email.trim() })); } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <AuthShell title="Reset your password" subtitle="We'll generate a secure reset link valid for 30 minutes." footer={<Link className="text-brand-600 font-medium hover:underline" to="/login">Back to sign in</Link>}>
      {done ? (
        <div className="card p-5 text-sm text-slate-600 space-y-3">
          <p>{done.message}</p>
          {done.devResetLink
            ? <div className="rounded-xl bg-amber-50 text-amber-800 p-3 text-xs">Email delivery is not configured in development. Use this link: <Link className="underline break-all font-medium" to={new URL(done.devResetLink).pathname}>Open reset page</Link></div>
            : <p className="text-xs text-slate-400">If email delivery is configured on the server, you'll receive the link shortly.</p>}
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="Email"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" /></Field>
          <button className="btn-primary w-full py-3" disabled={busy}>{busy && <Spinner />}Send reset link</button>
        </form>
      )}
    </AuthShell>
  );
}

export function ResetPassword() {
  const { token } = useParams();
  const nav = useNavigate();
  const [f, setF] = useState({ password: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) return toast.error('Use 8+ characters with a letter and a number');
    if (f.password !== f.confirm) return toast.error('Passwords do not match');
    setBusy(true);
    try { await post(`/auth/reset-password/${token}`, { password: f.password }); toast.success('Password updated. Please sign in.'); nav('/login'); }
    catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <AuthShell title="Choose a new password" subtitle="Use at least 8 characters with a letter and a number.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="New password"><Input type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
        <Field label="Confirm password"><Input type="password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} /></Field>
        <button className="btn-primary w-full py-3" disabled={busy}>{busy && <Spinner />}Update password</button>
      </form>
    </AuthShell>
  );
}
