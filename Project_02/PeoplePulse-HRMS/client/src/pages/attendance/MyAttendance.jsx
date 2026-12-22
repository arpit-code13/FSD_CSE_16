import { useState } from 'react';
import { CalendarCheck } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { get } from '../../services/api';
import { Badge, Card, CardHeader, EmptyState, PageHeader, Select, StatCard } from '../../components/ui';
import DataTable from '../../components/DataTable';
import CheckInCard from '../../components/CheckInCard';
import { fdate, ftime, hours, MONTHS } from '../../utils/format';

export default function MyAttendance() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const today = useFetch(() => get('/attendance/today'));
  const hist = useFetch(() => get('/attendance/my', { month, year }), [month, year]);
  const s = hist.data?.summary;
  const reloadAll = () => { today.reload(); hist.reload(); };

  return (
    <div className="space-y-6">
      <PageHeader title="My attendance" subtitle={today.data ? `Office starts at ${today.data.config.officeStart} (${today.data.config.timezone}). Late after a ${today.data.config.graceMinutes}-minute grace period.` : 'Check in, check out and review your history.'} />
      <div className="grid gap-4 lg:grid-cols-3">
        <CheckInCard record={today.data?.data} onChange={reloadAll} />
        <div className="lg:col-span-2 grid grid-cols-2 md:grid-cols-3 gap-4">
          <StatCard label="Present" value={s?.present ?? '–'} tone="green" icon={CalendarCheck} sub="On-time days" />
          <StatCard label="Late" value={s?.late ?? '–'} tone="amber" sub="Late arrivals" />
          <StatCard label="Half days" value={s?.halfDay ?? '–'} tone="amber" />
          <StatCard label="On leave" value={s?.leave ?? '–'} tone="violet" />
          <StatCard label="Absent" value={s?.absent ?? '–'} tone="red" />
          <StatCard label="Total hours" value={s ? hours(s.totalHours) : '–'} tone="sky" sub={`${MONTHS[month - 1]} ${year}`} />
        </div>
      </div>
      <Card>
        <CardHeader title="Attendance history" action={<div className="flex gap-2"><Select className="w-36" value={month} onChange={(e) => setMonth(+e.target.value)}>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</Select><Select className="w-24" value={year} onChange={(e) => setYear(+e.target.value)}>{[0, 1, 2].map((i) => <option key={i}>{now.getFullYear() - i}</option>)}</Select></div>} />
        <DataTable rows={hist.data?.data} loading={hist.loading} error={hist.error} onRetry={hist.reload} rowKey="_id" empty={<EmptyState title="No attendance records" text="Nothing recorded for this month." />}
          columns={[{ header: 'Date', render: (r) => <b className="font-medium text-slate-900">{fdate(r.date)}</b> }, { header: 'Check-in', render: (r) => ftime(r.checkIn) }, { header: 'Check-out', render: (r) => r.checkOut ? ftime(r.checkOut) : <span className="text-amber-600">Not checked out</span> }, { header: 'Hours', render: (r) => hours(r.workingHours) }, { header: 'Status', render: (r) => <Badge>{r.display}</Badge> }]} />
      </Card>
    </div>
  );
}
