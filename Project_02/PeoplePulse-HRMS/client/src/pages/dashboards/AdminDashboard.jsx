import { Link } from 'react-router-dom';
import { Users, UserCheck, Building2, CalendarCheck, UserX, Hourglass, Wallet, ArrowRight } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { get } from '../../services/api';
import { Avatar, Badge, Card, CardHeader, EmptyState, ErrorState, PageHeader, PageSkeleton, Progress, SegBar, StatCard } from '../../components/ui';
import { BarSeries, Donut, TrendArea } from '../../components/charts';
import { useAuth } from '../../context/AuthContext';
import { compactInr, fdate, greeting, inr } from '../../utils/format';

export default function AdminDashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(() => get('/dashboard/admin'));
  if (loading) return <PageSkeleton />;
  if (error) return <Card><ErrorState message={error} onRetry={reload} /></Card>;
  const d = data.data; const s = d.stats; const p = d.payroll;
  const paidPct = p.count ? Math.round((p.paidCount / p.count) * 100) : 0;
  const sc = { Active: '#10B981', Probation: '#F59E0B', Inactive: '#94A3B8', Terminated: '#EF4444' };

  return (
    <div className="space-y-6">
      <PageHeader title={`${greeting()}, ${user.name.split(' ')[0]}`} subtitle="Here's what's happening across your organisation today."
        actions={<><Link to="/employees/new" className="btn-primary"><Users className="h-4 w-4" />Add employee</Link><Link to="/payroll" className="btn-secondary"><Wallet className="h-4 w-4" />Run payroll</Link></>} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Total employees" value={s.totalEmployees} icon={Users} sub={`${s.activeEmployees} active`} />
        <StatCard label="Departments" value={s.totalDepartments} icon={Building2} tone="violet" sub="Across the organisation" />
        <StatCard label="Pending leave requests" value={s.pendingLeaves} icon={Hourglass} tone="amber" sub={<Link to="/leaves" className="text-brand-600 font-medium">Review requests</Link>} />
        <StatCard label="Present today" value={s.presentToday} icon={CalendarCheck} tone="green" sub={`of ${s.trackedEmployees} tracked employees`} />
        <StatCard label="Absent today" value={s.absentToday} icon={UserX} tone="red" sub={`${s.onLeaveToday} on approved leave`} />
        <Card className="p-5">
          <div className="flex items-center justify-between"><p className="text-sm text-slate-500">Payroll · {p.monthLabel} {p.year}</p><div className="h-9 w-9 rounded-xl bg-indigo-50 text-indigo-600 grid place-items-center"><Wallet className="h-[18px] w-[18px]" /></div></div>
          {p.count ? <>
            <p className="text-[28px] leading-none font-semibold text-slate-900 mt-3 tracking-tight">{compactInr(p.net)}</p>
            <div className="mt-3"><Progress value={paidPct} color="#10B981" /></div>
            <p className="text-xs text-slate-500 mt-2">{p.paidCount} paid · {p.pendingCount} pending ({inr(p.pendingAmount)})</p>
          </> : <><p className="text-sm text-slate-500 mt-3">Not generated yet for this month.</p><Link to="/payroll" className="text-sm text-brand-600 font-medium mt-2 inline-block">Generate payroll</Link></>}
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2"><CardHeader title="Attendance trend" subtitle="Check-ins per month, last 6 months" /><div className="px-3 pb-4"><TrendArea data={d.attendanceTrend} xKey="month" series={[{ key: 'present', name: 'Check-ins', color: '#4F46E5' }, { key: 'late', name: 'Late arrivals', color: '#F59E0B' }]} /></div></Card>
        <Card><CardHeader title="Employees by department" /><div className="px-4 pb-4"><Donut data={d.departmentDistribution.filter((x) => x.value > 0)} centerLabel="Employees" centerValue={s.totalEmployees} /></div></Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2"><CardHeader title="Monthly payroll" subtitle="Net salary paid or pending, last 6 months" /><div className="px-3 pb-4"><BarSeries data={d.payrollTrend} xKey="month" series={[{ key: 'net', name: 'Net payroll', color: '#8B5CF6' }]} format={compactInr} /></div></Card>
        <Card><CardHeader title="Employment status" /><div className="px-5 pb-5"><SegBar items={d.statusDistribution.map((x) => ({ label: x.name, value: x.value, color: sc[x.name] || '#64748B' }))} /></div></Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader title="Recent additions" action={<Link to="/employees" className="text-xs text-brand-600 font-medium inline-flex items-center gap-1">All employees<ArrowRight className="h-3 w-3" /></Link>} />
          <div className="divide-y divide-slate-100">
            {d.recentEmployees.length === 0 && <EmptyState title="No employees yet" />}
            {d.recentEmployees.map((e) => (
              <Link to={`/employees/${e._id}`} key={e._id} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                <Avatar name={e.name} src={e.avatar} /><div className="min-w-0 flex-1"><p className="text-sm font-medium text-slate-900 truncate">{e.name}</p><p className="text-xs text-slate-500 truncate">{e.designation} · {e.department || 'No department'}</p></div>
                <div className="text-right"><Badge>{e.status}</Badge><p className="text-[11px] text-slate-400 mt-1">Joined {fdate(e.joiningDate)}</p></div>
              </Link>
            ))}
          </div>
        </Card>
        <Card>
          <CardHeader title="Recent leave applications" action={<Link to="/leaves" className="text-xs text-brand-600 font-medium inline-flex items-center gap-1">Manage<ArrowRight className="h-3 w-3" /></Link>} />
          <div className="divide-y divide-slate-100">
            {d.recentLeaves.length === 0 && <EmptyState icon={UserCheck} title="No leave applications" />}
            {d.recentLeaves.map((l) => (
              <div key={l._id} className="flex items-center gap-3 px-5 py-3">
                <Avatar name={l.employee?.user?.name} /><div className="min-w-0 flex-1"><p className="text-sm font-medium text-slate-900 truncate">{l.employee?.user?.name}</p><p className="text-xs text-slate-500">{l.leaveType} · {fdate(l.startDate)} – {fdate(l.endDate)} · {l.days}d</p></div>
                <Badge>{l.status}</Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
