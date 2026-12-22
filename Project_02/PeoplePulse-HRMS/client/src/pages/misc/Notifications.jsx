import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Bell, CalendarDays, CheckCheck, Info, Megaphone, Wallet } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import { errMsg, get, post, put } from '../../services/api';
import { Card, EmptyState, ErrorState, Field, Input, Modal, PageHeader, Pagination, Select, Skeleton, Spinner, Tabs, Textarea } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { fdatetime, timeAgo } from '../../utils/format';

const ICON = { LEAVE: CalendarDays, PAYROLL: Wallet, ANNOUNCEMENT: Megaphone, SYSTEM: Info, GENERAL: Info };

export default function Notifications() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [tab, setTab] = useState('all');
  const [page, setPage] = useState(1);
  const [compose, setCompose] = useState(false);
  const { data, loading, error, reload } = useFetch(() => get('/notifications', { page, limit: 10, unread: tab === 'unread' ? 'true' : undefined }), [page, tab]);

  const open = async (n) => { if (!n.isRead) { await put(`/notifications/${n._id}/read`).catch(() => {}); reload(); } if (n.link) nav(n.link); };
  const readAll = async () => { try { await put('/notifications/read-all'); toast.success('All notifications marked as read'); reload(); } catch (e) { toast.error(errMsg(e)); } };

  return (
    <>
      <PageHeader title="Notifications" subtitle={data ? `${data.unreadCount} unread` : ' '}
        actions={<>{user.role === 'ADMIN' && <button className="btn-primary" onClick={() => setCompose(true)}><Megaphone className="h-4 w-4" />New announcement</button>}<button className="btn-secondary" onClick={readAll} disabled={!data?.unreadCount}><CheckCheck className="h-4 w-4" />Mark all as read</button></>} />
      <div className="mb-4"><Tabs value={tab} onChange={(v) => { setTab(v); setPage(1); }} tabs={[{ value: 'all', label: 'All' }, { value: 'unread', label: 'Unread' }]} /></div>
      <Card>
        {error ? <ErrorState message={error} onRetry={reload} /> : loading ? <div className="p-5 space-y-4">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-14" />)}</div>
          : data.data.length === 0 ? <EmptyState icon={Bell} title={tab === 'unread' ? 'No unread notifications' : 'No notifications yet'} text="Leave updates, payroll and announcements will appear here." />
          : <div className="divide-y divide-slate-100">{data.data.map((n) => { const I = ICON[n.type] || Info; return (
            <button key={n._id} onClick={() => open(n)} className={`w-full text-left flex gap-4 px-5 py-4 hover:bg-slate-50 ${n.isRead ? '' : 'bg-brand-50/40'}`}>
              <div className="h-10 w-10 rounded-xl bg-brand-50 text-brand-600 grid place-items-center shrink-0"><I className="h-5 w-5" /></div>
              <div className="flex-1 min-w-0"><p className="text-sm font-semibold text-slate-900 flex items-center gap-2">{n.title}{!n.isRead && <span className="h-2 w-2 rounded-full bg-brand-500" />}</p><p className="text-sm text-slate-600 mt-0.5">{n.message}</p></div>
              <span className="text-xs text-slate-400 whitespace-nowrap" title={fdatetime(n.createdAt)}>{timeAgo(n.createdAt)}</span>
            </button>); })}</div>}
        <Pagination pagination={data?.pagination} onChange={setPage} />
      </Card>
      {compose && <Announce onClose={() => setCompose(false)} onSent={() => { setCompose(false); reload(); }} />}
    </>
  );
}

function Announce({ onClose, onSent }) {
  const [f, setF] = useState({ title: '', message: '', audience: 'ALL' });
  const [busy, setBusy] = useState(false);
  const send = async () => {
    if (f.title.trim().length < 3) return toast.error('Title must be at least 3 characters');
    if (f.message.trim().length < 3) return toast.error('Message must be at least 3 characters');
    setBusy(true);
    try { const r = await post('/notifications/announcements', f); toast.success(r.message); onSent(); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} title="New HR announcement" subtitle="Delivered as an in-app notification." footer={<><button className="btn-secondary" onClick={onClose}>Cancel</button><button className="btn-primary" onClick={send} disabled={busy}>{busy && <Spinner />}Send</button></>}>
      <div className="space-y-4">
        <Field label="Audience"><Select value={f.audience} onChange={(e) => setF({ ...f, audience: e.target.value })}><option value="ALL">Everyone</option><option value="MANAGER">Managers</option><option value="EMPLOYEE">Employees</option></Select></Field>
        <Field label="Title"><Input value={f.title} maxLength={120} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label="Message"><Textarea value={f.message} maxLength={500} onChange={(e) => setF({ ...f, message: e.target.value })} /></Field>
      </div>
    </Modal>
  );
}
