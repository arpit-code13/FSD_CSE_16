import useFetch from '../../hooks/useFetch';
import { get } from '../../services/api';
import { Card, CardHeader, EmptyState, ErrorState, PageHeader, PageSkeleton } from '../../components/ui';
import { BarSeries, Donut, TrendArea } from '../../components/charts';
import { compactInr } from '../../utils/format';

export default function Analytics() {
  const { data, loading, error, reload } = useFetch(() => get('/dashboard/analytics'));
  if (loading) return <PageSkeleton />;
  if (error) return <Card><ErrorState message={error} onRetry={reload} /></Card>;
  const d = data.data;
  return (
    <div className="space-y-6">
      <PageHeader title="Analytics" subtitle="Workforce, attendance, leave and payroll insights computed from live data." />
      <div className="grid gap-4 xl:grid-cols-2">
        <Card><CardHeader title="Attendance quality" subtitle="On-time vs late check-ins, last 6 months" /><div className="px-3 pb-4"><BarSeries stacked data={d.attendanceTrend} xKey="month" series={[{ key: 'onTime', name: 'On time', color: '#10B981' }, { key: 'late', name: 'Late', color: '#F59E0B' }]} /></div></Card>
        <Card><CardHeader title="Payroll: gross vs net" subtitle="Last 6 months" /><div className="px-3 pb-4"><TrendArea data={d.payrollTrend} xKey="month" format={compactInr} series={[{ key: 'gross', name: 'Gross', color: '#8B5CF6' }, { key: 'net', name: 'Net', color: '#4F46E5' }]} /></div></Card>
        <Card><CardHeader title="Hiring" subtitle="New joiners per month" /><div className="px-3 pb-4"><BarSeries data={d.hiresByMonth} xKey="month" series={[{ key: 'hires', name: 'Hires', color: '#0EA5E9' }]} /></div></Card>
        <Card><CardHeader title="Leave taken this year" subtitle="Approved days by type" />{d.leaveByType.length ? <div className="px-4 pb-4"><Donut data={d.leaveByType} centerLabel="days" /></div> : <EmptyState title="No approved leave yet" />}</Card>
        <Card className="xl:col-span-2"><CardHeader title="Payroll by department" subtitle={d.payrollPeriod ? `Net salary, ${d.payrollPeriod}` : 'No payroll generated yet'} />{d.payrollByDepartment.length ? <div className="px-3 pb-4"><BarSeries layout="vertical" data={d.payrollByDepartment} xKey="name" series={[{ key: 'net', name: 'Net payroll', color: '#4F46E5' }]} format={compactInr} height={Math.max(180, d.payrollByDepartment.length * 56)} /></div> : <EmptyState title="No payroll data" text="Generate payroll to see department-wise cost." />}</Card>
      </div>
    </div>
  );
}
