import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ArrowLeft, Download, Printer, Activity } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { download, errMsg, get } from '../../services/api';
import { Badge, Card, ErrorState, PageSkeleton, Spinner } from '../../components/ui';
import { fdate, inr2, MONTHS } from '../../utils/format';

export default function SalarySlip() {
  const { id } = useParams();
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const { data, loading, error, reload } = useFetch(() => get(`/payroll/${id}`), [id]);
  if (loading) return <PageSkeleton />;
  if (error) return <Card><ErrorState message={error} onRetry={reload} /></Card>;
  const p = data.data; const e = p.employee;
  const period = `${MONTHS[p.month - 1]} ${p.year}`;
  const pdf = async () => {
    setBusy(true);
    try { await download(`/payroll/${id}/slip`, `Salary-Slip-${e.employeeId}-${p.year}-${String(p.month).padStart(2, '0')}.pdf`); } catch (x) { toast.error(errMsg(x)); } finally { setBusy(false); }
  };
  const Row = ({ l, v, bold }) => <div className={`flex justify-between py-2.5 text-sm ${bold ? 'font-semibold text-slate-900' : 'text-slate-600'}`}><span>{l}</span><span>{inr2(v)}</span></div>;

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <div className="flex items-center justify-between print:hidden">
        <button onClick={() => nav(-1)} className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800"><ArrowLeft className="h-4 w-4" />Back</button>
        <div className="flex gap-2"><button className="btn-secondary" onClick={() => window.print()}><Printer className="h-4 w-4" />Print</button><button className="btn-primary" onClick={pdf} disabled={busy}>{busy ? <Spinner /> : <Download className="h-4 w-4" />}Download PDF</button></div>
      </div>
      <Card className="overflow-hidden">
        <div className="bg-navy-900 text-white px-8 py-6 flex items-center justify-between">
          <div className="flex items-center gap-3"><div className="h-10 w-10 rounded-xl bg-gradient-to-br from-brand-500 to-violet-500 grid place-items-center"><Activity className="h-5 w-5" /></div><div><p className="font-semibold">PeoplePulse HRMS</p><p className="text-xs text-slate-400">Salary slip</p></div></div>
          <div className="text-right"><p className="text-xs text-slate-400">Pay period</p><p className="font-semibold">{period}</p></div>
        </div>
        <div className="p-8">
          <div className="grid sm:grid-cols-2 gap-x-10 gap-y-3 text-sm">
            {[['Employee', e.user?.name], ['Employee ID', e.employeeId], ['Department', e.department?.name || '—'], ['Designation', e.designation], ['Email', e.user?.email], ['Paid on', fdate(p.paidOn)]].map(([k, v]) => <div key={k} className="flex justify-between border-b border-slate-100 pb-2"><span className="text-slate-500">{k}</span><span className="font-medium text-slate-900">{v}</span></div>)}
          </div>
          <div className="grid md:grid-cols-2 gap-8 mt-8">
            <div><p className="text-xs font-semibold text-brand-600 mb-1">EARNINGS</p><div className="divide-y divide-slate-100"><Row l="Basic salary" v={p.basic} /><Row l="House rent allowance (HRA)" v={p.hra} /><Row l="Other allowances" v={p.allowances} /><Row l="Bonus" v={p.bonus} /><Row l="Gross salary" v={p.gross} bold /></div></div>
            <div><p className="text-xs font-semibold text-brand-600 mb-1">DEDUCTIONS</p><div className="divide-y divide-slate-100"><Row l="Total deductions" v={p.deductions} bold /></div></div>
          </div>
          <div className="mt-8 rounded-2xl bg-navy-900 text-white p-5 flex items-center justify-between"><div><p className="text-xs text-slate-400">NET SALARY</p><p className="text-2xl font-semibold mt-1">{inr2(p.net)}</p></div><Badge tone={p.status === 'Paid' ? 'green' : 'amber'}>{p.status}</Badge></div>
          {p.remarks && <p className="text-xs text-slate-500 mt-4">Remarks: {p.remarks}</p>}
          <p className="text-[11px] text-slate-400 text-center mt-6">This is a system-generated salary slip and does not require a signature.</p>
        </div>
      </Card>
    </div>
  );
}
