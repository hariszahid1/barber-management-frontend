import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import useApi from '../../hooks/useApi';
import useStaffActions from '../../hooks/useStaffActions';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { Alert, Avatar, Button, EmptyState, Icon, PageHeader, Skeleton, StatCard, StatusBadge } from '../../components/ui';
import { addDaysISO, dateTime, fmtDate, fmtTime, isPast, relativeDay, todayISO } from '../../lib/format';

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

export default function BarberOverview() {
  const { user } = useAuth();
  const { formatMoney } = useSettings();
  const profileQ = useApi(() => api.get('/barbers/me/profile').then((r) => r.data.profile), []);
  const apptQ = useApi(() => api.get('/appointments/mine').then((r) => r.data.appointments), []);
  const { handlers, modals } = useStaffActions((u) =>
    apptQ.setData((list) => list.map((a) => (a._id === u._id ? { ...a, ...u } : a)))
  );

  const stats = useMemo(() => {
    const list = apptQ.data || [];
    const today = todayISO();
    const week = addDaysISO(today, 7);
    const month = today.slice(0, 7);
    const active = (a) => ['pending', 'confirmed'].includes(a.status);
    const todays = list.filter((a) => a.date === today && (active(a) || a.status === 'completed'));
    const completedMonth = list.filter((a) => a.status === 'completed' && a.date.startsWith(month));
    return {
      todays,
      pending: list.filter((a) => a.status === 'pending' && !isPast(a)),
      week: list.filter((a) => active(a) && a.date >= today && a.date < week).length,
      revenue: completedMonth.reduce((s, a) => s + (a.price || 0), 0),
      completedMonth: completedMonth.length,
      toComplete: list.filter((a) => a.status === 'confirmed' && dateTime(a.date, a.startTime) <= new Date()),
      next: list.find((a) => active(a) && !isPast(a)),
    };
  }, [apptQ.data]);

  const profile = profileQ.data;
  const loading = apptQ.loading;

  return (
    <>
      <PageHeader
        eyebrow={fmtDate(todayISO(), { year: true })}
        title={`${greeting()}, ${user.name.split(' ')[0]}`}
        subtitle={
          loading
            ? 'Loading your day...'
            : stats.todays.length
              ? `You have ${stats.todays.length} appointment${stats.todays.length === 1 ? '' : 's'} today.`
              : 'Your chair is free today.'
        }
        actions={
          profile && (
            <Link to={`/barbers/${user.id}`} className="btn btn-secondary">
              <Icon name="eye" />
              <span>View public page</span>
            </Link>
          )
        }
      />

      {profile && !profile.isApproved && (
        <div className="banner">
          <Icon name="shield" />
          <div>
            <strong>Your shop is awaiting approval.</strong> Customers will see it as soon as an administrator reviews
            your profile. Meanwhile, set up your services and hours.
          </div>
        </div>
      )}
      {profile && profile.services?.filter((s) => s.isActive).length === 0 && (
        <div className="banner">
          <Icon name="scissors" />
          <div style={{ flex: 1 }}>
            <strong>Add your first service</strong> so customers can start booking.
          </div>
          <Link to="/barber/services" className="btn btn-sm">
            Add service
          </Link>
        </div>
      )}

      {apptQ.error && (
        <div style={{ marginBottom: 20 }}>
          <Alert tone="error" onRetry={apptQ.reload}>
            {apptQ.error}
          </Alert>
        </div>
      )}

      <div className="stats stagger">
        <StatCard dark icon="calendar" label="Today" value={stats.todays.length} loading={loading} sub={stats.next ? `Next: ${relativeDay(stats.next.date)}, ${fmtTime(stats.next.startTime)}` : 'Nothing upcoming'} />
        <StatCard icon="bell" label="Pending requests" value={stats.pending.length} loading={loading} sub={stats.pending.length ? 'Waiting for your answer' : 'All caught up'} />
        <StatCard icon="clock" label="Next 7 days" value={stats.week} loading={loading} sub="Active bookings" />
        <StatCard icon="wallet" label="Earned this month" value={<span style={{ fontSize: 30 }}>{formatMoney(stats.revenue)}</span>} loading={loading} sub={`${stats.completedMonth} completed`} />
      </div>

      <div className="grid-2 section-gap">
        <section className="card">
          <div className="card-head">
            <h2>Today's schedule</h2>
            <span className="spacer" />
            <Link to="/barber/appointments" className="link small">
              Full calendar
            </Link>
          </div>
          {loading ? (
            <div className="card-body stack">
              <Skeleton h={48} />
              <Skeleton h={48} />
            </div>
          ) : !stats.todays.length ? (
            <EmptyState icon="coffee" title="No appointments today">
              Enjoy the quiet, or share your page to fill the chair.
            </EmptyState>
          ) : (
            <div className="timeline" style={{ padding: '6px 0 10px' }}>
              {stats.todays.map((a) => (
                <div key={a._id} className="tl-item">
                  <div className="tl-time">{fmtTime(a.startTime)}</div>
                  <div className="tl-rail">
                    <span className={`tl-dot ${a.status === 'completed' || isPast(a) ? 'done' : ''}`} />
                  </div>
                  <div className="tl-body row wrap" style={{ gap: 10 }}>
                    <Avatar name={a.customer?.name} size="sm" />
                    <div style={{ flex: 1, minWidth: 140 }}>
                      <strong>{a.customer?.name}</strong>
                      <div className="muted small">
                        {a.service?.name} · until {fmtTime(a.endTime)}
                      </div>
                    </div>
                    <StatusBadge status={a.status} short />
                    {a.status === 'confirmed' && dateTime(a.date, a.startTime) <= new Date() && (
                      <Button size="sm" variant="secondary" icon="check" onClick={() => handlers.complete(a)}>
                        Done
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="stack" style={{ gap: 20 }}>
          <section className="card">
            <div className="card-head">
              <h2>Booking requests</h2>
              <span className="spacer" />
              {profile && (
                <span className="muted small">{profile.autoConfirm ? 'Auto-confirm on' : 'Manual approval'}</span>
              )}
            </div>
            {loading ? (
              <div className="card-body">
                <Skeleton h={48} />
              </div>
            ) : !stats.pending.length ? (
              <EmptyState icon="checkCircle" title="No pending requests">
                {profile?.autoConfirm
                  ? 'Bookings are confirmed automatically. You can switch to manual approval under Hours.'
                  : 'New requests will appear here for you to accept or decline.'}
              </EmptyState>
            ) : (
              stats.pending.slice(0, 5).map((a) => (
                <div key={a._id} className="list-item">
                  <Avatar name={a.customer?.name} size="sm" />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <strong>{a.customer?.name}</strong>
                    <div className="muted small">
                      {a.service?.name} · {relativeDay(a.date)}, {fmtTime(a.startTime)}
                    </div>
                  </div>
                  <Button size="sm" variant="ghost" icon="x" aria-label="Decline" data-tip="Decline" onClick={() => handlers.decline(a)} />
                  <Button size="sm" icon="check" onClick={() => handlers.confirm(a)}>
                    Accept
                  </Button>
                </div>
              ))
            )}
          </section>

          {stats.toComplete.length > 0 && (
            <section className="card">
              <div className="card-head">
                <h2>Ready to close out</h2>
              </div>
              {stats.toComplete.slice(0, 4).map((a) => (
                <div key={a._id} className="list-item">
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <strong>{a.customer?.name}</strong>
                    <div className="muted small">
                      {a.service?.name} · {relativeDay(a.date)}, {fmtTime(a.startTime)}
                    </div>
                  </div>
                  <Button size="sm" variant="secondary" icon="checkCircle" onClick={() => handlers.complete(a)}>
                    Complete
                  </Button>
                </div>
              ))}
            </section>
          )}
        </div>
      </div>
      {modals}
    </>
  );
}
