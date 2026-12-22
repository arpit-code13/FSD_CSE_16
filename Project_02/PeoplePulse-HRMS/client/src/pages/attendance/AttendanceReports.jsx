import { useState } from 'react';
import { Download } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { get } from '../../services/api';
import { Card, CardHeader, PageHeader, Progress, Select, StatCard } from '../../components/ui';
import DataTable from '../../components/DataTable';
import { BarSeries } from '../../components/charts';
import { downloadCSV, hours, MONTHS, toCSV } from '../../utils/format';

export default function AttendanceReports({ team }) {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [department, setDepartment] = useState('');
  const depts = useFetch(() => (team ? Promise.resolve(null) : get('/departments')));
  const { data, loading, error, reload } = useFetch(() => get('/attendance/reports', { month, year, department }), [month, year, department]);
  const rows = data?.data || [];
  const tot = rows.reduce((a, r) => ({ present: a.present + r.present, late: a.late + r.late, absent: a.absent + r.absent, leave: a.leave + r.leave }), { present: 0, late: 0, absent: 0, leave: 0 });
  const avg = rows.length ? Math.round(rows.reduce((s, r) => s + r.attendancePct, 0) / rows.length) : 0;

  const exportCsv = () => downloadCSV(`attendance-${year}-${String(month).padStart(2, '0')}.csv`, toCSV(rows, [
    { header: 'Employee ID', value: (r) => r.employee.employeeId }, { header: 'Name', value: (r) => r.employee.name }, { header: 'Department', value: (r) => r.employee.department },
    { header: 'Present', value: (r) => r.present }, { header: 'Late', value: (r) => r.late }, { header: 'Half days', value: (r) => r.halfDay }, { header: 'Leave', value: (r) => r.leave },
    { header: 'Absent', value: (r) => r.absent }, { header: 'Total hours', value: (r) => r.totalHours }, { header: 'Attendance %', value: (r) => r.attendancePct }]));

  return (
    <div className="space-y-6">
      <PageHeader title={team ? 'Team reports' : 'Attendance reports'} subtitle="Monthly attendance summary per employee."
        actions={<><Select className="w-36" value={month} onChange={(e) => setMonth(+e.target.value)}>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</Select>
          <Select className="w-24" value={year} onChange={(e) => setYear(+e.target.value)}>{[0, 1, 2].map((i) => <option key={i}>{now.getFullYear() - i}</option>)}</Select>
          {!team && <Select className="w-48" value={department} onChange={(e) => setDepartment(e.target.value)}><option value="">All departments</option>{depts.data?.data.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}</Select>}
          <button className="btn-secondary" onClick={exportCsv} disabled={!rows.length}><Download className="h-4 w-4" />Export CSV</button></>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Average attendance" value={`${avg}%`} tone="indigo" /><StatCard label="On-time days" value={tot.present} tone="green" />
        <StatCard label="Late arrivals" value={tot.late} tone="amber" /><StatCard label="Absent days" value={tot.absent} tone="red" sub={`${tot.leave} leave days`} />
      </div>
      {rows.length > 0 && <Card><CardHeader title="Days by employee" /><div className="px-3 pb-4"><BarSeries stacked data={rows.map((r) => ({ name: r.employee.name.split(' ')[0], present: r.present, late: r.late + r.halfDay, leave: r.leave, absent: r.absent }))} xKey="name" series={[{ key: 'present', name: 'On time', color: '#10B981' }, { key: 'late', name: 'Late / half day', color: '#F59E0B' }, { key: 'leave', name: 'Leave', color: '#8B5CF6' }, { key: 'absent', name: 'Absent', color: '#EF4444' }]} /></div></Card>}
      <Card>
        <DataTable rows={rows} loading={loading} error={error} onRetry={reload} rowKey={(r) => r.employee._id}
          columns={[
            { header: 'Employee', render: (r) => <div><p className="font-medium text-slate-900">{r.employee.name}</p><p className="text-xs text-slate-500">{r.employee.employeeId} · {r.employee.department || '—'}</p></div> },
            { header: 'Present', render: (r) => r.present }, { header: 'Late', render: (r) => r.late }, { header: 'Half day', render: (r) => r.halfDay },
            { header: 'Leave', render: (r) => r.leave }, { header: 'Absent', render: (r) => <span className={r.absent ? 'text-red-600 font-medium' : ''}>{r.absent}</span> },
            { header: 'Hours', render: (r) => hours(r.totalHours) },
            { header: 'Attendance', render: (r) => <div className="flex items-center gap-2 min-w-[120px]"><div className="flex-1"><Progress value={r.attendancePct} color={r.attendancePct >= 90 ? '#10B981' : r.attendancePct >= 75 ? '#F59E0B' : '#EF4444'} /></div><span className="text-xs font-medium w-9">{r.attendancePct}%</span></div> },
          ]} />
      </Card>
    </div>
  );
}
