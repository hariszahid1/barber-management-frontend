import { Link } from 'react-router-dom';
import api from '../../api/client';
import useApi from '../../hooks/useApi';
import { useSettings } from '../../context/SettingsContext';
import { Alert, Avatar, EmptyState, Icon, PageHeader, Skeleton, StatCard, StatusBadge } from '../../components/ui';
import { fmtDate, fmtTime, parseDate, timeAgo, todayISO } from '../../lib/format';
import { feedTone } from './Activity';

// Status segment colors, validated as an adjacent sequence (green, amber, blue, red)
const SEGMENTS = [
  { key: 'confirmed', label: 'Confirmed', color: '#1f8a5b' },
  { key: 'pending', label: 'Pending', color: '#b5740f' },
  { key: 'completed', label: 'Completed', color: '#2f6db0' },
  { key: 'cancelled', label: 'Cancelled or declined', color: '#c0442c', merge: 'rejected' },
];

function BookingsChart({ daily }) {
  const max = Math.max(1, ...daily.map((d) => d.count));
  const total = daily.reduce((s, d) => s + d.count, 0);
  const today = todayISO();
  return (
    <figure style={{ margin: 0 }} aria-label={`Bookings per day over the last 14 days, ${total} in total`}>
      <div className="bars" role="list">
        {daily.map((d) => (
          <div
            key={d.date}
            role="listitem"
            className={`bar ${d.date === today ? 'today' : ''}`}
            data-tip={`${fmtDate(d.date)}: ${d.count} booking${d.count === 1 ? '' : 's'}`}
            aria-label={`${fmtDate(d.date)}: ${d.count}`}
            tabIndex={0}
          >
            <div className="bar-fill" style={{ height: `${(d.count / max) * 100}%` }} />
          </div>
        ))}
      </div>
      <div className="bar-labels" aria-hidden="true">
        {daily.map((d, i) => (
          <span key={d.date}>{i % 2 === 0 || d.date === today ? parseDate(d.date).getDate() : ''}</span>
        ))}
      </div>
    </figure>
  );
}

function StatusBreakdown({ breakdown }) {
  const rows = SEGMENTS.map((s) => ({ ...s, count: (breakdown[s.key] || 0) + (s.merge ? breakdown[s.merge] || 0 : 0) }));
  const total = rows.reduce((s, r) => s + r.count, 0);
  if (!total) return <p className="muted small">No appointments yet.</p>;
  return (
    <>
      <div className="stackbar" role="img" aria-label={rows.map((r) => `${r.label} ${r.count}`).join(', ')}>
        {rows
          .filter((r) => r.count)
          .map((r) => (
            <span key={r.key} style={{ flex: r.count, background: r.color }} data-tip={`${r.label}: ${r.count}`} />
          ))}
      </div>
      <div className="kv-list">
        {rows.map((r) => (
          <div key={r.key} className="kv">
            <i style={{ background: r.color }} />
            {r.label}
            <b>
              {r.count} <span className="muted small">({Math.round((r.count / total) * 100)}%)</span>
            </b>
          </div>
        ))}
      </div>
    </>
  );
}

export default function AdminOverview() {
  const { formatMoney } = useSettings();
  const { data, loading, error, reload } = useApi(() => api.get('/admin/dashboard').then((r) => r.data), []);
  const s = data?.stats || {};

  return (
    <>
      <PageHeader
        eyebrow="Admin"
        title="Platform overview"
        subtitle="Bookings, barbers and customers across ClipBook at a glance."
      />
      {error && (
        <div style={{ marginBottom: 20 }}>
          <Alert tone="error" onRetry={reload}>
            {error}
          </Alert>
        </div>
      )}
      {s.pendingBarbers > 0 && (
        <div className="banner">
          <Icon name="store" />
          <div style={{ flex: 1 }}>
            <strong>
              {s.pendingBarbers} barber{s.pendingBarbers === 1 ? '' : 's'} awaiting approval.
            </strong>{' '}
            They are hidden from customers until approved.
          </div>
          <Link to="/admin/barbers" className="btn btn-sm">
            Review
          </Link>
        </div>
      )}

      <div className="stats stagger">
        <StatCard dark icon="calendar" label="Active today" value={s.confirmedToday ?? 0} loading={loading} sub={`${s.upcoming ?? 0} upcoming in total`} />
        <StatCard icon="list" label="All appointments" value={s.appointments ?? 0} loading={loading} sub={`${s.completedThisMonth ?? 0} completed this month`} />
        <StatCard icon="store" label="Barbers" value={s.barbers ?? 0} loading={loading} sub={`${s.pendingBarbers ?? 0} pending approval`} />
        <StatCard icon="users" label="Customers" value={s.customers ?? 0} loading={loading} sub={`${s.inactiveUsers ?? 0} inactive or suspended users`} />
      </div>

      <div className="grid-2 section-gap">
        <section className="card">
          <div className="card-head">
            <h2>Bookings, last 14 days</h2>
            <span className="spacer" />
            <span className="muted small">by appointment date</span>
          </div>
          <div className="card-body">{loading ? <Skeleton h={200} /> : <BookingsChart daily={data?.daily || []} />}</div>
        </section>
        <section className="card">
          <div className="card-head">
            <h2>Status mix</h2>
          </div>
          <div className="card-body">
            {loading ? <Skeleton h={160} /> : <StatusBreakdown breakdown={data?.statusBreakdown || {}} />}
            <div className="divider" style={{ margin: '18px 0' }} />
            <div className="stat-label">
              <Icon name="wallet" />
              Completed revenue this month
            </div>
            <div className="serif tnum" style={{ fontSize: 32, marginTop: 6 }}>
              {loading ? <Skeleton w={120} h={30} /> : formatMoney(s.revenueThisMonth || 0)}
            </div>
          </div>
        </section>
      </div>

      <div className="grid-2 section-gap">
        <section className="card">
          <div className="card-head">
            <h2>Latest bookings</h2>
            <span className="spacer" />
            <Link to="/admin/appointments" className="link small">
              View all
            </Link>
          </div>
          {loading ? (
            <div className="card-body stack">
              <Skeleton h={40} />
              <Skeleton h={40} />
            </div>
          ) : !data?.recentAppointments?.length ? (
            <EmptyState icon="calendar" title="No bookings yet" />
          ) : (
            data.recentAppointments.map((a) => (
              <div key={a._id} className="list-item">
                <Avatar name={a.customer?.name || '?'} size="sm" />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong>{a.customer?.name}</strong>
                  <span className="muted"> booked </span>
                  <strong>{a.service?.name}</strong>
                  <div className="muted small">
                    {a.shop?.shopName || a.barber?.name} · {fmtDate(a.date)}, {fmtTime(a.startTime)}
                  </div>
                </div>
                <StatusBadge status={a.status} short />
              </div>
            ))
          )}
        </section>

        <div className="stack" style={{ gap: 20 }}>
          <section className="card">
            <div className="card-head">
              <h2>Top barbers</h2>
            </div>
            {loading ? (
              <div className="card-body">
                <Skeleton h={40} />
              </div>
            ) : !data?.topBarbers?.length ? (
              <EmptyState icon="store" title="No bookings yet" />
            ) : (
              data.topBarbers.map((b, i) => (
                <div key={b.id} className="list-item">
                  <span className="serif" style={{ width: 22, fontSize: 22, color: 'var(--brass)' }}>
                    {i + 1}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <strong>{b.shopName || b.name}</strong>
                    <div className="muted small">
                      {b.name}
                      {b.city ? ` · ${b.city}` : ''}
                    </div>
                  </div>
                  <span className="tnum">
                    <strong>{b.bookings}</strong> <span className="muted small">bookings</span>
                  </span>
                </div>
              ))
            )}
          </section>
          <section className="card">
            <div className="card-head">
              <h2>Recent activity</h2>
              <span className="spacer" />
              <Link to="/admin/activity" className="link small">
                View log
              </Link>
            </div>
            {loading ? (
              <div className="card-body">
                <Skeleton h={40} />
              </div>
            ) : !data?.recentActivity?.length ? (
              <EmptyState icon="activity" title="No activity yet" />
            ) : (
              data.recentActivity.slice(0, 5).map((e) => {
                const t = feedTone(e.action);
                return (
                  <div key={e._id} className="feed-item">
                    <span className={`feed-icon ${t.tone}`}>
                      <Icon name={t.icon} />
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div className="small">{e.message}</div>
                      <div className="muted small">{timeAgo(e.createdAt)}</div>
                    </div>
                  </div>
                );
              })
            )}
          </section>
        </div>
      </div>
    </>
  );
}
