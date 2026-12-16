import { useMemo, useState } from 'react';
import api from '../../api/client';
import useApi from '../../hooks/useApi';
import useStaffActions from '../../hooks/useStaffActions';
import { useSettings } from '../../context/SettingsContext';
import WeekCalendar from '../../components/WeekCalendar';
import AppointmentTicket from '../../components/AppointmentTicket';
import { Alert, Avatar, Button, DataTable, EmptyState, Input, Modal, PageHeader, RowActions, Skeleton, StatusBadge, Tabs } from '../../components/ui';
import { addDaysISO, fmtDate, fmtTime, isPast, parseDate, todayISO } from '../../lib/format';

const mondayOf = (iso) => {
  const d = parseDate(iso);
  return addDaysISO(iso, -((d.getDay() + 6) % 7));
};

export default function BarberAppointments() {
  const { formatMoney } = useSettings();
  const { data, setData, loading, error, reload } = useApi(() => api.get('/appointments/mine').then((r) => r.data.appointments), []);
  const profileQ = useApi(() => api.get('/barbers/me/profile').then((r) => r.data.profile), []);
  const [view, setView] = useState('list');
  const [tab, setTab] = useState('upcoming');
  const [q, setQ] = useState('');
  const [weekStart, setWeekStart] = useState(mondayOf(todayISO()));
  const [selected, setSelected] = useState(null);

  const update = (u) => {
    setData((list) => list.map((a) => (a._id === u._id ? { ...a, ...u } : a)));
    setSelected((s) => (s && s._id === u._id ? { ...s, ...u } : s));
  };
  const { actionsFor, modals } = useStaffActions(update);

  const groups = useMemo(() => {
    const list = data || [];
    const active = (a) => ['pending', 'confirmed'].includes(a.status);
    return {
      upcoming: list.filter((a) => active(a) && !isPast(a)),
      requests: list.filter((a) => a.status === 'pending'),
      past: list.filter((a) => a.status === 'completed' || (active(a) && isPast(a))),
      cancelled: list.filter((a) => ['cancelled', 'rejected'].includes(a.status)),
      all: list,
    };
  }, [data]);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = groups[tab] || [];
    return term
      ? list.filter((a) => [a.customer?.name, a.customer?.email, a.customer?.phone, a.service?.name].some((v) => v?.toLowerCase().includes(term)))
      : list;
  }, [groups, tab, q]);

  const columns = [
    {
      key: 'when',
      header: 'When',
      sortValue: (a) => a.date + a.startTime,
      render: (a) => (
        <div>
          <div className="cell-main">{fmtDate(a.date)}</div>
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
        <div className="row" style={{ gap: 10, justifyContent: 'inherit' }}>
          <Avatar name={a.customer?.name} size="sm" />
          <div>
            <div className="cell-main">{a.customer?.name}</div>
            <div className="cell-sub">{a.customer?.phone || a.customer?.email}</div>
          </div>
        </div>
      ),
    },
    { key: 'service', header: 'Service', sortValue: (a) => a.service?.name, render: (a) => a.service?.name },
    { key: 'price', header: 'Price', sortValue: (a) => a.price || 0, render: (a) => <span className="tnum">{formatMoney(a.price)}</span> },
    { key: 'status', header: 'Status', sortValue: (a) => a.status, render: (a) => <StatusBadge status={a.status} short /> },
    {
      key: 'actions',
      header: '',
      sortable: false,
      width: 60,
      render: (a) => (
        <div className="row" style={{ gap: 4, justifyContent: 'flex-end' }}>
          <Button size="sm" variant="ghost" icon="eye" aria-label="Details" onClick={() => setSelected(a)} />
          <RowActions items={actionsFor(a)} />
        </div>
      ),
    },
  ];

  const weekLabel = `${fmtDate(weekStart, { weekday: false })} to ${fmtDate(addDaysISO(weekStart, 6), { weekday: false, year: true })}`;

  return (
    <>
      <PageHeader
        title="Appointments"
        subtitle="Accept requests, reschedule, and close out completed visits."
        actions={
          <Tabs
            value={view}
            onChange={setView}
            items={[
              { value: 'list', label: 'List', icon: 'list' },
              { value: 'week', label: 'Week', icon: 'calendar' },
            ]}
          />
        }
      />

      {error && (
        <div style={{ marginBottom: 16 }}>
          <Alert tone="error" onRetry={reload}>
            {error}
          </Alert>
        </div>
      )}

      {view === 'list' ? (
        <DataTable
          columns={columns}
          rows={rows}
          loading={loading}
          initialSort={{ key: 'when', dir: tab === 'upcoming' || tab === 'requests' ? 'asc' : 'desc' }}
          toolbar={
            <>
              <Tabs
                value={tab}
                onChange={setTab}
                items={[
                  { value: 'upcoming', label: 'Upcoming', count: groups.upcoming.length },
                  { value: 'requests', label: 'Requests', count: groups.requests.length },
                  { value: 'past', label: 'Past' },
                  { value: 'cancelled', label: 'Cancelled' },
                  { value: 'all', label: 'All' },
                ]}
              />
              <span className="spacer" />
              <Input icon="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search customer or service" aria-label="Search" />
            </>
          }
          empty={
            <EmptyState icon="calendar" title={q ? 'No matches' : 'Nothing here yet'}>
              {q ? 'Try a different name or service.' : 'Appointments in this view will show up here.'}
            </EmptyState>
          }
        />
      ) : (
        <div className="card">
          <div className="table-toolbar">
            <Button variant="secondary" size="sm" icon="left" aria-label="Previous week" onClick={() => setWeekStart((w) => addDaysISO(w, -7))} />
            <Button variant="secondary" size="sm" onClick={() => setWeekStart(mondayOf(todayISO()))}>
              This week
            </Button>
            <Button variant="secondary" size="sm" icon="right" aria-label="Next week" onClick={() => setWeekStart((w) => addDaysISO(w, 7))} />
            <strong className="serif" style={{ fontSize: 22, marginLeft: 6 }}>
              {weekLabel}
            </strong>
            <span className="spacer" />
            <div className="legend">
              <span>
                <i style={{ background: 'var(--green-bg)', borderColor: 'var(--green)' }} /> Confirmed
              </span>
              <span>
                <i style={{ background: 'var(--amber-bg)', borderColor: 'var(--amber)' }} /> Pending
              </span>
              <span>
                <i style={{ background: 'var(--blue-bg)', borderColor: 'var(--blue)' }} /> Completed
              </span>
            </div>
          </div>
          {loading || profileQ.loading ? (
            <div className="card-body">
              <Skeleton h={420} />
            </div>
          ) : (
            <WeekCalendar
              weekStart={weekStart}
              appointments={data || []}
              workingHours={profileQ.data?.workingHours || []}
              blockedSlots={profileQ.data?.blockedSlots || []}
              onSelect={setSelected}
            />
          )}
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Appointment"
        footer={
          selected &&
          actionsFor(selected).filter((x) => x && x !== 'sep').length > 0 && (
            <div className="row wrap" style={{ gap: 8 }}>
              {actionsFor(selected)
                .filter((x) => x && x !== 'sep')
                .map((it) => (
                  <Button
                    key={it.label}
                    size="sm"
                    icon={it.icon}
                    variant={it.danger ? 'danger-ghost' : 'secondary'}
                    disabled={it.disabled}
                    onClick={() => {
                      it.onClick();
                      if (it.label === 'Reschedule' || it.danger) setSelected(null);
                    }}
                  >
                    {it.label}
                  </Button>
                ))}
            </div>
          )
        }
      >
        {selected && <AppointmentTicket appointment={selected} perspective="barber" />}
        {selected?.customer?.email && (
          <p className="muted small" style={{ marginTop: 12 }}>
            Contact: {selected.customer.email}
            {selected.customer.phone ? ` · ${selected.customer.phone}` : ''}
          </p>
        )}
      </Modal>
      {modals}
    </>
  );
}
