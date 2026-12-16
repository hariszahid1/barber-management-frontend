import { useMemo, useState } from 'react';
import api from '../../api/client';
import useApi from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Alert, Avatar, Badge, Button, DataTable, EmptyState, Field, Input, Modal, PageHeader, RowActions, Tabs, Textarea } from '../../components/ui';

const STATUS_TONE = { active: 'green', inactive: '', suspended: 'red' };

export default function AdminUsers() {
  const { user: me } = useAuth();
  const toast = useToast();
  const { data, setData, loading, error, reload } = useApi(() => api.get('/admin/users').then((r) => r.data.users), []);
  const [role, setRole] = useState('all');
  const [q, setQ] = useState('');
  const [pending, setPending] = useState(null); // { user, status }
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (data || []).filter(
      (u) => (role === 'all' || u.role === role) && (!term || [u.name, u.email, u.phone].some((v) => v?.toLowerCase().includes(term)))
    );
  }, [data, role, q]);

  const counts = useMemo(() => {
    const list = data || [];
    return { all: list.length, customer: list.filter((u) => u.role === 'customer').length, barber: list.filter((u) => u.role === 'barber').length, admin: list.filter((u) => u.role === 'admin').length };
  }, [data]);

  const apply = async () => {
    setSaving(true);
    try {
      const { data: res } = await api.patch(`/admin/users/${pending.user._id}/status`, { status: pending.status, reason });
      setData((list) => list.map((u) => (u._id === res.user._id ? { ...u, ...res.user } : u)));
      toast.success(`${pending.user.name} is now ${pending.status}`);
      setPending(null);
      window.dispatchEvent(new Event('counts:refresh'));
    } catch (e) {
      toast.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const ask = (u, status) => {
    setReason('');
    setPending({ user: u, status });
  };

  const columns = [
    {
      key: 'name',
      header: 'User',
      render: (u) => (
        <div className="row" style={{ gap: 10, justifyContent: 'inherit' }}>
          <Avatar name={u.name} size="sm" />
          <div>
            <div className="cell-main">
              {u.name}
              {String(u._id) === String(me.id) && <span className="muted small"> (you)</span>}
            </div>
            <div className="cell-sub">{u.email}</div>
          </div>
        </div>
      ),
    },
    { key: 'role', header: 'Role', render: (u) => <Badge plain tone={u.role === 'admin' ? 'brass' : u.role === 'barber' ? 'blue' : undefined}>{u.role}</Badge> },
    { key: 'phone', header: 'Phone', render: (u) => u.phone || <span className="muted">-</span> },
    { key: 'appointmentCount', header: 'Bookings', render: (u) => <span className="tnum">{u.appointmentCount}</span> },
    { key: 'createdAt', header: 'Joined', render: (u) => new Date(u.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) },
    {
      key: 'status',
      header: 'Status',
      render: (u) => (
        <span data-tip={u.statusReason || undefined}>
          <Badge tone={STATUS_TONE[u.status]}>{u.status}</Badge>
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      sortable: false,
      width: 50,
      render: (u) =>
        String(u._id) === String(me.id) ? null : (
          <RowActions
            items={[
              u.status !== 'active' && { label: 'Activate', icon: 'checkCircle', onClick: () => ask(u, 'active') },
              u.status !== 'inactive' && { label: 'Deactivate', icon: 'pause', onClick: () => ask(u, 'inactive') },
              u.status !== 'suspended' && 'sep',
              u.status !== 'suspended' && { label: 'Suspend', icon: 'ban', danger: true, onClick: () => ask(u, 'suspended') },
            ]}
          />
        ),
    },
  ];

  const copy = {
    active: { title: 'Activate account?', body: 'The user can sign in and use ClipBook again.', btn: 'Activate', variant: 'primary' },
    inactive: { title: 'Deactivate account?', body: 'The user is signed out and cannot sign in until reactivated. Barbers are hidden from search.', btn: 'Deactivate', variant: 'danger' },
    suspended: { title: 'Suspend account?', body: 'Use for policy violations. The user sees the reason when trying to sign in.', btn: 'Suspend', variant: 'danger' },
  }[pending?.status || 'active'];

  return (
    <>
      <PageHeader title="Users" subtitle="Every customer, barber and admin account on the platform." />
      {error ? (
        <Alert tone="error" onRetry={reload}>
          {error}
        </Alert>
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          loading={loading}
          toolbar={
            <>
              <Tabs
                value={role}
                onChange={setRole}
                items={[
                  { value: 'all', label: 'All', count: counts.all },
                  { value: 'customer', label: 'Customers', count: counts.customer },
                  { value: 'barber', label: 'Barbers', count: counts.barber },
                  { value: 'admin', label: 'Admins', count: counts.admin },
                ]}
              />
              <span className="spacer" />
              <Input icon="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, phone" aria-label="Search users" />
            </>
          }
          empty={<EmptyState icon="users" title="No users found">Try another search or filter.</EmptyState>}
        />
      )}
      <Modal
        open={Boolean(pending)}
        onClose={() => setPending(null)}
        title={copy.title}
        subtitle={pending && `${pending.user.name} · ${pending.user.email}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setPending(null)}>
              Cancel
            </Button>
            <Button variant={copy.variant} loading={saving} onClick={apply}>
              {copy.btn}
            </Button>
          </>
        }
      >
        <div className="stack">
          <Alert tone={pending?.status === 'active' ? 'info' : 'warn'}>{copy.body}</Alert>
          {pending?.status !== 'active' && (
            <Field label="Reason" hint="Recorded in the activity log">
              <Textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} rows={3} />
            </Field>
          )}
        </div>
      </Modal>
    </>
  );
}
