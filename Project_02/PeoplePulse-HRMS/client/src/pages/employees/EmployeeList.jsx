import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Eye, Pencil, Plus, UserX, Users } from 'lucide-react';
import useFetch, { useDebounce } from '../../hooks/useFetch';
import { del, errMsg, get } from '../../services/api';
import { Avatar, Badge, Card, ConfirmDialog, EmptyState, PageHeader, Pagination, SearchInput, Select } from '../../components/ui';
import DataTable from '../../components/DataTable';
import { fdate } from '../../utils/format';

// Admin: full directory with management actions.  Manager (team): read-only list of direct reports.
export default function EmployeeList({ team }) {
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const [search, setSearch] = useState(sp.get('search') || '');
  const [department, setDepartment] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  const q = useDebounce(search);
  const base = team ? '/team' : '/employees';

  const depts = useFetch(() => get('/departments'));
  const { data, loading, error, reload } = useFetch(() => get('/employees', { search: q, department, status, page, limit: 10 }), [q, department, status, page]);

  const deactivate = async () => {
    setBusy(true);
    try { await del(`/employees/${target._id}`); toast.success(`${target.user?.name} deactivated`); setTarget(null); reload(); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  const columns = [
    { header: 'Employee', render: (e) => <div className="flex items-center gap-3"><Avatar name={e.user?.name} src={e.avatar} /><div className="min-w-0"><p className="font-medium text-slate-900 truncate">{e.user?.name}</p><p className="text-xs text-slate-500 truncate">{e.user?.email}</p></div></div> },
    { header: 'ID', render: (e) => <span className="text-slate-500">{e.employeeId}</span> },
    { header: 'Department', render: (e) => e.department?.name || <span className="text-slate-400">Unassigned</span> },
    { header: 'Designation', render: (e) => e.designation },
    { header: 'Joined', render: (e) => fdate(e.joiningDate) },
    { header: 'Status', render: (e) => <Badge>{e.status}</Badge> },
    { header: '', headClass: 'text-right', className: 'text-right', render: (e) => (
      <div className="flex justify-end gap-1" onClick={(ev) => ev.stopPropagation()}>
        <Link to={`${base}/${e._id}`} className="btn-ghost btn-sm" title="View profile"><Eye className="h-4 w-4" /></Link>
        {!team && <Link to={`/employees/${e._id}/edit`} className="btn-ghost btn-sm" title="Edit"><Pencil className="h-4 w-4" /></Link>}
        {!team && e.status !== 'Inactive' && e.status !== 'Terminated' && <button className="btn-ghost btn-sm text-red-600 hover:bg-red-50" title="Deactivate" onClick={() => setTarget(e)}><UserX className="h-4 w-4" /></button>}
      </div>) },
  ];

  return (
    <>
      <PageHeader title={team ? 'Team members' : 'Employees'} subtitle={team ? 'People who report to you.' : 'Manage your organisation\'s employee directory.'}
        actions={!team && <Link to="/employees/new" className="btn-primary"><Plus className="h-4 w-4" />Add employee</Link>} />
      <Card>
        <div className="p-4 flex flex-col md:flex-row gap-3 border-b border-slate-100">
          <SearchInput className="md:flex-1" value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search by name, email, ID or designation" />
          <Select className="md:w-52" value={department} onChange={(e) => { setDepartment(e.target.value); setPage(1); }}><option value="">All departments</option>{depts.data?.data.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}</Select>
          <Select className="md:w-44" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option>{['Active', 'Probation', 'Inactive', 'Terminated'].map((s) => <option key={s}>{s}</option>)}</Select>
        </div>
        <DataTable columns={columns} rows={data?.data} loading={loading} error={error} onRetry={reload} onRowClick={(e) => nav(`${base}/${e._id}`)}
          empty={<EmptyState icon={Users} title={team ? 'No team members' : 'No employees found'} text={search || department || status ? 'Try changing your search or filters.' : team ? 'Employees assigned to you will appear here.' : 'Add your first employee to get started.'} action={!team && !search && <Link to="/employees/new" className="btn-primary">Add employee</Link>} />} />
        <Pagination pagination={data?.pagination} onChange={setPage} />
      </Card>
      <ConfirmDialog open={!!target} onClose={() => setTarget(null)} onConfirm={deactivate} loading={busy} danger title="Deactivate employee?" confirmText="Deactivate"
        message={<>{target?.user?.name} will lose access immediately. Their attendance, leave and payroll history is kept, and you can reactivate them by editing their status.</>} />
    </>
  );
}
