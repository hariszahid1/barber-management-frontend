import { useState } from 'react';
import api from '../../api/client';
import useApi from '../../hooks/useApi';
import useStaffActions from '../../hooks/useStaffActions';
import { useSettings } from '../../context/SettingsContext';
import { Alert, Button, DataTable, EmptyState, Input, PageHeader, RowActions, Select, StatusBadge } from '../../components/ui';
import { fmtDate, fmtTime } from '../../lib/format';

const STATUSES = [
  { value: '', label: 'All statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'rejected', label: 'Declined' },
];

export default function AdminAppointments() {
  const { formatMoney } = useSettings();
  const [filters, setFilters] = useState({ status: '', from: '', to: '', q: '' });
  const [applied, setApplied] = useState(filters);
  const { data, setData, loading, error, reload } = useApi(
    () =>
      api
        .get('/admin/appointments', {
          params: Object.fromEntries(Object.entries(applied).filter(([, v]) => v)),
        })
        .then((r) => r.data.appointments),
    [applied]
  );
  const { actionsFor, modals } = useStaffActions((u) => setData((list) => list.map((a) => (a._id === u._id ? { ...a, ...u } : a))));

  const set = (k) => (e) => {
    const next = { ...filters, [k]: e.target.value };
    setFilters(next);
    if (k !== 'q') setApplied(next);
  };

  const columns = [
    {
      key: 'when',
      header: 'When',
      sortValue: (a) => a.date + a.startTime,
      render: (a) => (
        <div>
          <div className="cell-main">{fmtDate(a.date, { year: true })}</div>
          <div className="cell-sub tnum">
            {fmtTime(a.startTime)} to {fmtTime(a.endTime)}
          </div>
        </div>
      ),
    },
    {
      key: 'customer',
      header: 'Customer',
      sortValue: (a) => a.customer?.name,
      render: (a) => (
        <div>
          <div className="cell-main">{a.customer?.name || 'Deleted user'}</div>
          <div className="cell-sub">{a.customer?.email}</div>
        </div>
      ),
    },
    {
      key: 'barber',
      header: 'Barber',
      sortValue: (a) => a.shop?.shopName || a.barber?.name,
      render: (a) => (
        <div>
          <div className="cell-main">{a.shop?.shopName || a.barber?.name}</div>
          <div className="cell-sub">{a.barber?.name}</div>
        </div>
      ),
    },
    { key: 'service', header: 'Service', sortValue: (a) => a.service?.name, render: (a) => a.service?.name },
    { key: 'price', header: 'Price', sortValue: (a) => a.price || 0, render: (a) => <span className="tnum">{formatMoney(a.price)}</span> },
    { key: 'status', header: 'Status', sortValue: (a) => a.status, render: (a) => <StatusBadge status={a.status} short /> },
    { key: 'actions', header: '', sortable: false, width: 50, render: (a) => <RowActions items={actionsFor(a)} /> },
  ];

  const dirty = Object.values(applied).some(Boolean);

  return (
    <>
      <PageHeader title="Appointments" subtitle="Every booking on the platform. Admins can confirm, reschedule, complete or cancel." />
      {error ? (
        <Alert tone="error" onRetry={reload}>
          {error}
        </Alert>
      ) : (
        <DataTable
          columns={columns}
          rows={data || []}
          loading={loading}
          pageSize={12}
          initialSort={{ key: 'when', dir: 'desc' }}
          toolbar={
            <form
              className="row wrap"
              style={{ width: '100%' }}
              onSubmit={(e) => {
                e.preventDefault();
                setApplied(filters);
              }}
            >
              <Input icon="search" value={filters.q} onChange={set('q')} placeholder="Customer or barber name, then Enter" aria-label="Search" />
              <div style={{ width: 170 }}>
                <Select value={filters.status} onChange={set('status')} options={STATUSES} aria-label="Status" />
              </div>
              <Input type="date" value={filters.from} onChange={set('from')} aria-label="From date" style={{ width: 160 }} />
              <span className="muted small">to</span>
              <Input type="date" value={filters.to} onChange={set('to')} aria-label="To date" style={{ width: 160 }} />
              {dirty && (
                <Button
                  variant="ghost"
                  size="sm"
                  icon="x"
                  onClick={() => {
                    const empty = { status: '', from: '', to: '', q: '' };
                    setFilters(empty);
                    setApplied(empty);
                  }}
                >
                  Clear
                </Button>
              )}
            </form>
          }
          empty={
            <EmptyState icon="calendar" title="No appointments match">
              Adjust the filters to widen the search.
            </EmptyState>
          }
        />
      )}
      {modals}
    </>
  );
}
