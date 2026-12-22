import { Link, useNavigate } from 'react-router-dom';
import { Wallet } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { get } from '../../services/api';
import { Badge, Card, CardHeader, EmptyState, PageHeader, StatCard } from '../../components/ui';
import DataTable from '../../components/DataTable';
import { BarSeries } from '../../components/charts';
import { compactInr, fdate, inr2, MONTHS } from '../../utils/format';

export default function MyPayroll() {
  const nav = useNavigate();
  const { data, loading, error, reload } = useFetch(() => get('/payroll/my'));
  const rows = data?.data || [];
  const latest = rows[0];
  return (
    <div className="space-y-6">
      <PageHeader title="My payroll" subtitle="Your monthly salary history and salary slips." />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Latest net salary" value={latest ? inr2(latest.net) : '–'} icon={Wallet} sub={latest ? `${MONTHS[latest.month - 1]} ${latest.year}` : 'No payroll yet'} />
        <StatCard label="Latest gross" value={latest ? inr2(latest.gross) : '–'} tone="violet" />
        <StatCard label="Payslips available" value={rows.length} tone="green" />
      </div>
      {rows.length > 1 && <Card><CardHeader title="Net salary trend" /><div className="px-3 pb-4"><BarSeries data={[...rows].reverse().slice(-12).map((r) => ({ month: `${MONTHS[r.month - 1].slice(0, 3)} ${String(r.year).slice(2)}`, net: r.net }))} xKey="month" series={[{ key: 'net', name: 'Net salary', color: '#4F46E5' }]} format={compactInr} height={220} /></div></Card>}
      <Card>
        <DataTable rows={rows} loading={loading} error={error} onRetry={reload} onRowClick={(p) => nav(`/salary-slip/${p._id}`)} empty={<EmptyState icon={Wallet} title="No payroll records" text="Your salary slips will appear here once HR generates payroll." />}
          columns={[
            { header: 'Pay period', render: (p) => <b className="font-medium text-slate-900">{MONTHS[p.month - 1]} {p.year}</b> }, { header: 'Basic', render: (p) => inr2(p.basic) }, { header: 'Gross', render: (p) => inr2(p.gross) },
            { header: 'Deductions', render: (p) => inr2(p.deductions) }, { header: 'Net salary', render: (p) => <b>{inr2(p.net)}</b> }, { header: 'Paid on', render: (p) => fdate(p.paidOn) },
            { header: 'Status', render: (p) => <Badge>{p.status}</Badge> }, { header: '', render: (p) => <Link to={`/salary-slip/${p._id}`} className="text-brand-600 font-medium text-sm" onClick={(e) => e.stopPropagation()}>View slip</Link> },
          ]} />
      </Card>
    </div>
  );
}
