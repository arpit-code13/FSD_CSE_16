import { useState } from 'react';
import { toast } from 'react-toastify';
import { LogIn, LogOut, Clock } from 'lucide-react';
import { Badge, Card, Spinner } from './ui';
import { post, errMsg } from '../services/api';
import { fdate, ftime, hours } from '../utils/format';

// Check-in / check-out widget. `record` is today's attendance record (or null).
export default function CheckInCard({ record, onChange }) {
  const [busy, setBusy] = useState(false);
  const act = async (path) => {
    setBusy(true);
    try { const r = await post(path); toast.success(r.message); onChange?.(); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  const state = !record ? 'idle' : record.checkOut ? 'done' : 'in';
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500 inline-flex items-center gap-2"><Clock className="h-4 w-4" />Today's attendance</p>
        <Badge tone={state === 'idle' ? 'slate' : state === 'in' ? 'green' : 'indigo'}>{state === 'idle' ? 'Not checked in' : state === 'in' ? 'Checked in' : 'Day complete'}</Badge>
      </div>
      <p className="text-2xl font-semibold text-slate-900 mt-3">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      <div className="grid grid-cols-3 gap-3 mt-4 text-sm">
        <div><p className="text-xs text-slate-500">Check-in</p><p className="font-medium text-slate-900 mt-0.5">{ftime(record?.checkIn)}{record?.isLate && <span className="text-amber-600 text-xs ml-1">late</span>}</p></div>
        <div><p className="text-xs text-slate-500">Check-out</p><p className="font-medium text-slate-900 mt-0.5">{ftime(record?.checkOut)}</p></div>
        <div><p className="text-xs text-slate-500">Hours</p><p className="font-medium text-slate-900 mt-0.5">{hours(record?.workingHours)}</p></div>
      </div>
      {record && record.date && state === 'in' && record.date !== new Date().toLocaleDateString('en-CA') && <p className="text-xs text-amber-600 mt-3">Open check-in from {fdate(record.date)}. Check out to close it.</p>}
      <div className="mt-5">
        {state === 'idle' && <button className="btn-primary w-full" disabled={busy} onClick={() => act('/attendance/checkin')}>{busy ? <Spinner /> : <LogIn className="h-4 w-4" />}Check in</button>}
        {state === 'in' && <button className="btn-danger w-full" disabled={busy} onClick={() => act('/attendance/checkout')}>{busy ? <Spinner /> : <LogOut className="h-4 w-4" />}Check out</button>}
        {state === 'done' && <p className="text-sm text-center text-slate-500">You're done for today. See you tomorrow.</p>}
      </div>
    </Card>
  );
}
