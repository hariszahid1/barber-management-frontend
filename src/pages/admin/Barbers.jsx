import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import useApi from '../../hooks/useApi';
import { useToast } from '../../context/ToastContext';
import { Alert, Avatar, Badge, Button, DataTable, EmptyState, Input, PageHeader, RowActions, Tabs } from '../../components/ui';

export default function AdminBarbers() {
  const toast = useToast();
  const { data, setData, loading, error, reload } = useApi(() => api.get('/admin/barbers').then((r) => r.data.profiles), []);
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(null);

  const setApproval = async (p, isApproved) => {
    setBusy(p._id);
    try {
      await api.patch(`/admin/barbers/${p.user._id}/approval`, { isApproved });
      setData((list) => list.map((x) => (x._id === p._id ? { ...x, isApproved } : x)));
      toast.success(isApproved ? `${p.shopName} is now listed` : `${p.shopName} was unlisted`);
      window.dispatchEvent(new Event('counts:refresh'));
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(null);
    }
  };

  const list = data || [];
  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return list.filter(
      (p) =>
        (tab === 'all' || (tab === 'pending' ? !p.isApproved : p.isApproved)) &&
        (!term || [p.shopName, p.user?.name, p.user?.email, p.city].some((v) => v?.toLowerCase().includes(term)))
    );
  }, [list, tab, q]);

  const columns = [
    {
      key: 'shopName',
      header: 'Shop',
      render: (p) => (
        <div className="row" style={{ gap: 10, justifyContent: 'inherit' }}>
          <Avatar name={p.shopName} tile size="sm" />
          <div>
            <div className="cell-main">{p.shopName}</div>
            <div className="cell-sub">
              {p.user?.name} · {p.user?.email}
            </div>
          </div>
        </div>
      ),
    },
    { key: 'city', header: 'City', render: (p) => p.city || <span className="muted">-</span> },
    { key: 'serviceCount', header: 'Services', render: (p) => <span className="tnum">{p.serviceCount}</span> },
    { key: 'bookingCount', header: 'Bookings', render: (p) => <span className="tnum">{p.bookingCount}</span> },
    {
      key: 'isApproved',
      header: 'Listing',
      sortValue: (p) => (p.isApproved ? 1 : 0),
      render: (p) => (
        <div className="row wrap" style={{ gap: 6, justifyContent: 'inherit' }}>
          {p.isApproved ? <Badge tone="green">Listed</Badge> : <Badge tone="amber" className="pulse">Pending</Badge>}
          {p.user && !p.user.isActive && <Badge tone="red">Account off</Badge>}
        </div>
      ),
    },
    {
      key: 'actions',
      header: '',
      sortable: false,
      render: (p) => (
        <div className="row" style={{ gap: 6, justifyContent: 'flex-end' }}>
          {!p.isApproved && (
            <Button size="sm" icon="check" loading={busy === p._id} onClick={() => setApproval(p, true)}>
              Approve
            </Button>
          )}
          <RowActions
            items={[
              p.isApproved && p.user?.isActive && { label: 'View public page', icon: 'eye', onClick: () => window.open(`/barbers/${p.user._id}`, '_blank', 'noopener') },
              p.isApproved
                ? { label: 'Unlist from search', icon: 'ban', danger: true, onClick: () => setApproval(p, false) }
                : { label: 'Approve listing', icon: 'check', onClick: () => setApproval(p, true) },
            ]}
          />
        </div>
      ),
    },
  ];

  const pendingCount = list.filter((p) => !p.isApproved).length;

  return (
    <>
      <PageHeader
        title="Barbers"
        subtitle="Approve new shops and control which barbers appear to customers."
        actions={
          <Link to="/admin/settings" className="btn btn-secondary">
            Approval settings
          </Link>
        }
      />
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
                value={tab}
                onChange={setTab}
                items={[
                  { value: 'all', label: 'All', count: list.length },
                  { value: 'pending', label: 'Pending', count: pendingCount },
                  { value: 'listed', label: 'Listed', count: list.length - pendingCount },
                ]}
              />
              <span className="spacer" />
              <Input icon="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search shop, barber, city" aria-label="Search barbers" />
            </>
          }
          empty={
            <EmptyState icon="store" title={tab === 'pending' ? 'No pending approvals' : 'No barbers found'}>
              {tab === 'pending' ? 'New barber sign-ups that need review will appear here.' : 'Try another search.'}
            </EmptyState>
          }
        />
      )}
    </>
  );
}
