import { useState } from 'react';
import { Users } from 'lucide-react';
import useFetch, { useDebounce } from '../../hooks/useFetch';
import { get } from '../../services/api';
import { Avatar, Badge, Card, EmptyState, Input, PageHeader, Pagination, SearchInput, Select, Tabs } from '../../components/ui';
import DataTable from '../../components/DataTable';
import { fdate, ftime, hours, todayISO } from '../../utils/format';

// Admin: whole company. Manager (team): own team only. The server enforces the scope.
export default function AttendanceManagement({ team }) {
  const [tab, setTab] = useState('daily');
  return (
    <>
      <PageHeader title={team ? 'Team attendance' : 'Attendance management'} subtitle={team ? 'Monitor your team\'s daily attendance.' : 'Daily status for every employee, plus the full record log.'} />
      <div className="mb-4"><Tabs value={tab} onChange={setTab} tabs={[{ value: 'daily', label: 'Daily overview' }, { value: 'records', label: 'All records' }]} /></div>
      {tab === 'daily' ? <Daily team={team} /> : <Records team={team} />}
    </>
  );
}

function Daily({ team }) {
  const [date, setDate] = useState(todayISO());
  const [department, setDepartment] = useState('');
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const q = useDebounce(search);
  const depts = useFetch(() => (team ? Promise.resolve(null) : get('/departments')));
  const { data, loading, error, reload } = useFetch(() => get('/attendance/daily', { date, department, status, search: q, page, limit: 10 }), [date, department, status, q, page]);
  const c = data?.counts;
  const chips = [['', 'All', c?.total], ['Present', 'Present', c?.present], ['Late', 'Late', c?.late], ['Half Day', 'Half day', c?.halfDay], ['On Leave', 'On leave', c?.onLeave], ['Absent', 'Absent', c?.absent]];
  return (
    <Card>
      <div className="p-4 flex flex-col lg:flex-row gap-3 border-b border-slate-100">
        <Input type="date" className="lg:w-44" value={date} max="2100-01-01" onChange={(e) => { setDate(e.target.value || todayISO()); setPage(1); }} />
        {!team && <Select className="lg:w-52" value={department} onChange={(e) => { setDepartment(e.target.value); setPage(1); }}><option value="">All departments</option>{depts.data?.data.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}</Select>}
        <SearchInput className="lg:flex-1" value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search employee" />
      </div>
      <div className="px-4 py-3 flex flex-wrap gap-2 border-b border-slate-100">
        {chips.map(([v, l, n]) => <button key={l} onClick={() => { setStatus(v); setPage(1); }} className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${status === v ? 'bg-brand-600 text-white border-brand-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}>{l}{n !== undefined && <span className="ml-1.5 opacity-70">{n}</span>}</button>)}
      </div>
      <DataTable rows={data?.data} loading={loading} error={error} onRetry={reload} rowKey={(r) => r.employee._id} empty={<EmptyState icon={Users} title="No employees found" text="Try a different date or filter." />}
        columns={[
          { header: 'Employee', render: (r) => <div className="flex items-center gap-3"><Avatar name={r.employee.name} src={r.employee.avatar} size="sm" /><div><p className="font-medium text-slate-900">{r.employee.name}</p><p className="text-xs text-slate-500">{r.employee.employeeId}</p></div></div> },
          { header: 'Department', render: (r) => r.employee.department || '—' },
          { header: 'Status', render: (r) => <Badge>{r.status}</Badge> },
          { header: 'Check-in', render: (r) => ftime(r.checkIn) }, { header: 'Check-out', render: (r) => ftime(r.checkOut) }, { header: 'Hours', render: (r) => hours(r.workingHours) },
        ]} />
      <Pagination pagination={data?.pagination} onChange={setPage} />
    </Card>
  );
}

function Records({ team }) {
  const [f, setF] = useState({ employee: '', department: '', from: '', to: '', late: '' });
  const [page, setPage] = useState(1);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setPage(1); };
  const emps = useFetch(() => get('/employees', { limit: 100 }));
  const depts = useFetch(() => (team ? Promise.resolve(null) : get('/departments')));
  const { data, loading, error, reload } = useFetch(() => get('/attendance', { ...f, page, limit: 10 }), [f, page]);
  return (
    <Card>
      <div className="p-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5 border-b border-slate-100">
        <Select value={f.employee} onChange={set('employee')}><option value="">All employees</option>{emps.data?.data.map((e) => <option key={e._id} value={e._id}>{e.user?.name}</option>)}</Select>
        {!team && <Select value={f.department} onChange={set('department')}><option value="">All departments</option>{depts.data?.data.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}</Select>}
        <Input type="date" value={f.from} onChange={set('from')} aria-label="From date" />
        <Input type="date" value={f.to} onChange={set('to')} aria-label="To date" />
        <Select value={f.late} onChange={set('late')}><option value="">All arrivals</option><option value="true">Late arrivals only</option></Select>
      </div>
      <DataTable rows={data?.data} loading={loading} error={error} onRetry={reload}
        columns={[
          { header: 'Date', render: (r) => fdate(r.date) },
          { header: 'Employee', render: (r) => <div><p className="font-medium text-slate-900">{r.employee?.user?.name}</p><p className="text-xs text-slate-500">{r.employee?.department?.name || '—'}</p></div> },
          { header: 'Check-in', render: (r) => ftime(r.checkIn) }, { header: 'Check-out', render: (r) => ftime(r.checkOut) },
          { header: 'Hours', render: (r) => hours(r.workingHours) }, { header: 'Status', render: (r) => <Badge>{r.display}</Badge> },
        ]} />
      <Pagination pagination={data?.pagination} onChange={setPage} />
    </Card>
  );
}
