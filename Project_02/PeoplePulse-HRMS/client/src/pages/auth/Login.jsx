import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Eye, EyeOff } from 'lucide-react';
import AuthShell from './AuthShell';
import { Field, Input, Spinner } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { errMsg } from '../../services/api';

const DEMO = [
  ['HR Admin', 'hr.admin@peoplepulse.com', 'Admin@123'],
  ['Manager', 'rahul.verma@peoplepulse.com', 'Manager@123'],
  ['Employee', 'arjun.mehta@peoplepulse.com', 'Employee@123'],
];

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email)) er.email = 'Enter a valid email address';
    if (!form.password) er.password = 'Password is required';
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try { const u = await login(form.email.trim(), form.password); toast.success(`Welcome back, ${u.name.split(' ')[0]}`); nav('/dashboard'); }
    catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <AuthShell title="Sign in to PeoplePulse" subtitle="Enter your work email and password to continue."
      footer={<>New employee? <Link className="text-brand-600 font-medium hover:underline" to="/register">Create an account</Link></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Email" error={errors.email}><Input type="email" autoComplete="email" placeholder="you@company.com" value={form.email} onChange={set('email')} error={errors.email} /></Field>
        <Field label="Password" error={errors.password}>
          <div className="relative">
            <Input type={show ? 'text' : 'password'} autoComplete="current-password" placeholder="Your password" value={form.password} onChange={set('password')} error={errors.password} className="pr-11" />
            <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600" aria-label="Toggle password visibility">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
          </div>
        </Field>
        <div className="text-right -mt-1"><Link to="/forgot-password" className="text-xs text-brand-600 font-medium hover:underline">Forgot password?</Link></div>
        <button className="btn-primary w-full py-3" disabled={busy}>{busy && <Spinner />}Sign in</button>
      </form>
      {import.meta.env.VITE_SHOW_DEMO_LOGINS !== 'false' && (
        <div className="mt-7 pt-6 border-t border-slate-200">
          <p className="text-xs text-slate-500 mb-3">Demo accounts (fills the form)</p>
          <div className="grid grid-cols-3 gap-2">{DEMO.map(([l, email, password]) => <button key={l} type="button" onClick={() => setForm({ email, password })} className="btn-secondary btn-sm py-2">{l}</button>)}</div>
        </div>
      )}
    </AuthShell>
  );
}
