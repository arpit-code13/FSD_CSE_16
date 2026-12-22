import { Link } from 'react-router-dom';
import { CalendarPlus, Wallet, ArrowRight, Briefcase } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { get } from '../../services/api';
import { Avatar, Badge, Card, CardHeader, EmptyState, ErrorState, PageHeader, PageSkeleton, Progress, StatCard } from '../../components/ui';
import { BarSeries } from '../../components/charts';
import CheckInCard from '../../components/CheckInCard';
import { fdate, greeting, inr, MONTHS } from '../../utils/format';

export default function EmployeeDashboard() {
  const { data, loading, error, reload } = useFetch(() => get('/dashboard/employee'));
  if (loading) return <PageSkeleton />;
  if (error) return <Card><ErrorState message={error} onRetry={reload} /></Card>;
  const d = data.data; const p = d.profile; const b = d.leaveBalance; const m = d.monthSummary; const pay = d.latestPayroll;
  const total = (m.present + m.late + m.halfDay + m.absent + m.leave) || 1;
  return (
    <div className="space-y-6">
      <PageHeader title={`${greeting()}, ${p.name.split(' ')[0]}`} subtitle="Your day at a glance." actions={<Link to="/leave/apply" className="btn-primary"><CalendarPlus className="h-4 w-4" />Apply for leave</Link>} />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <div className="flex items-center gap-4"><Avatar name={p.name} src={p.avatar} size="lg" /><div className="min-w-0"><p className="font-semibold text-slate-900 truncate">{p.name}</p><p className="text-sm text-slate-500 truncate">{p.designation}</p><Badge>{p.status}</Badge></div></div>
          <dl className="mt-5 space-y-2.5 text-sm">
            {[['Employee ID', p.employeeId], ['Department', p.department || '—'], ['Reporting to', p.manager || '—'], ['Joined', fdate(p.joiningDate)]].map(([k, v]) => <div key={k} className="flex justify-between"><dt className="text-slate-500">{k}</dt><dd className="font-medium text-slate-800">{v}</dd></div>)}
          </dl>
        </Card>
        <CheckInCard record={d.today} onChange={reload} />
        <Card className="p-5">
          <p className="text-sm text-slate-500 inline-flex items-center gap-2"><Wallet className="h-4 w-4" />Latest salary</p>
          {pay ? <>
            <p className="text-[28px] font-semibold text-slate-900 mt-3 tracking-tight">{inr(pay.net)}</p>
            <p className="text-xs text-slate-500 mt-1">{MONTHS[pay.month - 1]} {pay.year} · net salary</p>
            <div className="flex items-center justify-between mt-4"><Badge>{pay.status}</Badge><Link to={`/salary-slip/${pay._id}`} className="text-sm text-brand-600 font-medium inline-flex items-center gap-1">View slip<ArrowRight className="h-3.5 w-3.5" /></Link></div>
          </> : <EmptyState icon={Briefcase} title="No payroll yet" text="Your first salary slip will appear here." />}
        </Card>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[['Casual leave', b.casual, 12, '#4F46E5'], ['Sick leave', b.sick, 10, '#10B981'], ['Earned leave', b.earned, 15, '#8B5CF6']].map(([l, v, max, c]) => (
          <StatCard key={l} label={l} value={`${v} days`} sub={<div className="mt-1"><Progress value={(v / max) * 100} color={c} /></div>} />
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2"><CardHeader title="Attendance overview" subtitle="This month" />
          <div className="px-5 pb-5">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-5">
              {[['Present', m.present, 'text-emerald-600'], ['Late', m.late, 'text-amber-600'], ['Half day', m.halfDay, 'text-amber-600'], ['On leave', m.leave, 'text-violet-600'], ['Absent', m.absent, 'text-red-600']].map(([k, v, c]) => <div key={k} className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">{k}</p><p className={`text-xl font-semibold ${c}`}>{v}</p></div>)}
            </div>
            <Progress value={((m.present + m.late + m.halfDay) / total) * 100} color="#4F46E5" />
            <p className="text-xs text-slate-500 mt-2">{m.totalHours} hours worked this month</p>
            {d.lastDays.length > 0 && <div className="mt-4"><p className="text-xs text-slate-500 mb-1">Hours worked, last {d.lastDays.length} days</p><BarSeries data={d.lastDays} xKey="day" series={[{ key: 'hours', name: 'Hours', color: '#6366F1' }]} height={160} /></div>}
          </div></Card>
        <Card><CardHeader title="Recent leave requests" action={<Link to="/leave/history" className="text-xs text-brand-600 font-medium">View all</Link>} />
          <div className="divide-y divide-slate-100">
            {d.recentLeaves.length === 0 && <EmptyState title="No leave requests" text="Requests you submit will show up here." />}
            {d.recentLeaves.map((l) => <div key={l._id} className="px-5 py-3 flex items-center justify-between gap-2"><div><p className="text-sm font-medium">{l.leaveType} leave · {l.days}d</p><p className="text-xs text-slate-500">{fdate(l.startDate)} – {fdate(l.endDate)}</p></div><Badge>{l.status}</Badge></div>)}
          </div></Card>
      </div>
    </div>
  );
}
