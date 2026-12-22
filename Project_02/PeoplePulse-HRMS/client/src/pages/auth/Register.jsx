import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import AuthShell from './AuthShell';
import { Field, Input, Spinner } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { errMsg } from '../../services/api';

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [f, setF] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (f.name.trim().length < 2) er.name = 'Enter your full name';
    if (!/^\S+@\S+\.\S+$/.test(f.email)) er.email = 'Enter a valid email address';
    if (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) er.password = 'Use 8+ characters with at least one letter and one number';
    if (f.confirm !== f.password) er.confirm = 'Passwords do not match';
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try { await register({ name: f.name.trim(), email: f.email.trim(), password: f.password }); toast.success('Account created'); nav('/dashboard'); }
    catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <AuthShell title="Create your account" subtitle="Employee accounts only. HR assigns your department and role after sign-up."
      footer={<>Already registered? <Link className="text-brand-600 font-medium hover:underline" to="/login">Sign in</Link></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Full name" error={errors.name}><Input value={f.name} onChange={set('name')} error={errors.name} placeholder="Your full name" /></Field>
        <Field label="Work email" error={errors.email}><Input type="email" value={f.email} onChange={set('email')} error={errors.email} placeholder="you@company.com" /></Field>
        <Field label="Password" error={errors.password}><Input type="password" value={f.password} onChange={set('password')} error={errors.password} placeholder="At least 8 characters" /></Field>
        <Field label="Confirm password" error={errors.confirm}><Input type="password" value={f.confirm} onChange={set('confirm')} error={errors.confirm} placeholder="Repeat password" /></Field>
        <button className="btn-primary w-full py-3" disabled={busy}>{busy && <Spinner />}Create account</button>
      </form>
    </AuthShell>
  );
}
