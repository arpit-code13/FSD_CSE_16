import { Link } from 'react-router-dom';
import { Users, UserCheck, UserX, Hourglass, CalendarDays, Clock, ArrowRight } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { get } from '../../services/api';
import { Avatar, Badge, Card, CardHeader, EmptyState, ErrorState, PageHeader, PageSkeleton, StatCard } from '../../components/ui';
import { BarSeries } from '../../components/charts';
import { useAuth } from '../../context/AuthContext';
import { fdate, greeting, timeAgo } from '../../utils/format';

export default function ManagerDashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(() => get('/dashboard/manager'));
  if (loading) return <PageSkeleton />;
  if (error) return <Card><ErrorState message={error} onRetry={reload} /></Card>;
  const d = data.data; const s = d.stats;
  return (
    <div className="space-y-6">
      <PageHeader title={`${greeting()}, ${user.name.split(' ')[0]}`} subtitle="Your team at a glance."
        actions={<><Link to="/leave-approvals" className="btn-primary"><CalendarDays className="h-4 w-4" />Leave approvals</Link><Link to="/my-attendance" className="btn-secondary"><Clock className="h-4 w-4" />My attendance</Link></>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Team members" value={s.teamSize} icon={Users} />
        <StatCard label="Present today" value={s.presentToday} icon={UserCheck} tone="green" sub={`${s.onLeaveToday} on leave`} />
        <StatCard label="Absent today" value={s.absentToday} icon={UserX} tone="red" />
        <StatCard label="Pending leave requests" value={s.pendingLeaves} icon={Hourglass} tone="amber" />
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2"><CardHeader title="Team attendance" subtitle="Last 7 working days" />
          <div className="px-3 pb-4"><BarSeries stacked data={d.teamAttendance} xKey="day" series={[{ key: 'present', name: 'On time', color: '#10B981' }, { key: 'late', name: 'Late', color: '#F59E0B' }, { key: 'leave', name: 'On leave', color: '#8B5CF6' }, { key: 'absent', name: 'Absent', color: '#EF4444' }]} /></div></Card>
        <Card><CardHeader title="Pending approvals" action={<Link to="/leave-approvals" className="text-xs text-brand-600 font-medium inline-flex items-center gap-1">View all<ArrowRight className="h-3 w-3" /></Link>} />
          <div className="divide-y divide-slate-100">
            {d.pendingLeaves.length === 0 && <EmptyState icon={UserCheck} title="All caught up" text="No pending requests from your team." />}
            {d.pendingLeaves.map((l) => <div key={l._id} className="px-5 py-3 flex items-center gap-3"><Avatar name={l.employee?.user?.name} size="sm" /><div className="min-w-0"><p className="text-sm font-medium truncate">{l.employee?.user?.name}</p><p className="text-xs text-slate-500">{l.leaveType} · {fdate(l.startDate)} · {l.days}d</p></div></div>)}
          </div></Card>
      </div>
      <Card><CardHeader title="Recent team activity" />
        <div className="divide-y divide-slate-100">
          {d.recentActivity.length === 0 && <EmptyState title="No activity yet" />}
          {d.recentActivity.map((a, i) => <div key={i} className="px-5 py-3 flex items-center gap-3"><div className={`h-8 w-8 rounded-lg grid place-items-center ${a.type === 'leave' ? 'bg-violet-50 text-violet-600' : 'bg-emerald-50 text-emerald-600'}`}>{a.type === 'leave' ? <CalendarDays className="h-4 w-4" /> : <Clock className="h-4 w-4" />}</div><p className="text-sm text-slate-700 flex-1">{a.title}</p>{a.type === 'leave' && <Badge>{a.detail}</Badge>}<span className="text-xs text-slate-400">{timeAgo(a.time)}</span></div>)}
        </div></Card>
    </div>
  );
}
