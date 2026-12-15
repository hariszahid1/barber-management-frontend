import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import useApi from '../hooks/useApi';
import { useSettings } from '../context/SettingsContext';
import AppointmentTicket from '../components/AppointmentTicket';
import { ReasonModal, RescheduleModal } from '../components/AppointmentModals';
import { Alert, Button, EmptyState, PageHeader, Skeleton, Tabs } from '../components/ui';
import { dateTime, isPast } from '../lib/format';

export default function MyAppointments() {
  const { settings } = useSettings();
  const { data, setData, loading, error, reload } = useApi(() => api.get('/appointments/mine').then((r) => r.data.appointments), []);
  const [tab, setTab] = useState('upcoming');
  const [moving, setMoving] = useState(null);
  const [cancelling, setCancelling] = useState(null);

  const groups = useMemo(() => {
    const list = data || [];
    const active = (a) => ['pending', 'confirmed'].includes(a.status);
    const upcoming = list.filter((a) => active(a) && !isPast(a));
    const past = list.filter((a) => a.status === 'completed' || (active(a) && isPast(a))).reverse();
    const cancelled = list.filter((a) => ['cancelled', 'rejected'].includes(a.status)).reverse();
    return { upcoming, past, cancelled };
  }, [data]);

  const replace = (updated) => setData((list) => list.map((a) => (a._id === updated._id ? { ...a, ...updated } : a)));

  const withinCutoff = (a) => (dateTime(a.date, a.startTime) - Date.now()) / 3600000 < settings.cancellationCutoffHours;

  const list = groups[tab];
  const next = groups.upcoming[0];

  return (
    <div className="container" style={{ paddingTop: 40 }}>
      <PageHeader
        eyebrow="Your bookings"
        title="My appointments"
        subtitle={`Change or cancel for free up to ${settings.cancellationCutoffHours} hour${settings.cancellationCutoffHours === 1 ? '' : 's'} before your appointment.`}
        actions={
          <Link to="/barbers" className="btn">
            Book a new appointment
          </Link>
        }
      />

      <div style={{ marginBottom: 22 }}>
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { value: 'upcoming', label: 'Upcoming', count: groups.upcoming.length },
            { value: 'past', label: 'Past', count: groups.past.length },
            { value: 'cancelled', label: 'Cancelled', count: groups.cancelled.length },
          ]}
        />
      </div>

      {error ? (
        <Alert tone="error" onRetry={reload}>
          {error}
        </Alert>
      ) : loading ? (
        <div className="stack">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} h={140} r={18} />
          ))}
        </div>
      ) : !list.length ? (
        <div className="card">
          <EmptyState
            icon={tab === 'cancelled' ? 'xCircle' : 'calendar'}
            title={tab === 'upcoming' ? 'Nothing booked yet' : tab === 'past' ? 'No past visits' : 'No cancellations'}
            action={
              tab === 'upcoming' && (
                <Link to="/barbers" className="btn">
                  Find a barber
                </Link>
              )
            }
          >
            {tab === 'upcoming'
              ? 'When you book a chair it will show up here with everything you need.'
              : tab === 'past'
                ? 'Your completed appointments will be listed here.'
                : 'Cancelled and declined bookings will appear here.'}
          </EmptyState>
        </div>
      ) : (
        <div className="stack stagger">
          {list.map((a) => {
            const locked = tab === 'upcoming' && withinCutoff(a);
            const lockMsg = `Changes close ${settings.cancellationCutoffHours} h before the appointment. Contact the shop directly.`;
            return (
              <AppointmentTicket
                key={a._id}
                appointment={a}
                featured={tab === 'upcoming' && a._id === next?._id}
                muted={tab !== 'upcoming'}
                actions={
                  tab === 'upcoming' ? (
                    <>
                      <span data-tip={locked ? lockMsg : undefined}>
                        <Button size="sm" variant={a._id === next?._id ? 'accent' : 'secondary'} icon="calendar" disabled={locked} onClick={() => setMoving(a)}>
                          Reschedule
                        </Button>
                      </span>
                      <span data-tip={locked ? lockMsg : undefined}>
                        <Button size="sm" variant="danger-ghost" icon="x" disabled={locked} onClick={() => setCancelling(a)}>
                          Cancel
                        </Button>
                      </span>
                    </>
                  ) : (
                    a.barber?._id && (
                      <Link to={`/barbers/${a.barber._id}`} className="btn btn-secondary btn-sm">
                        Book again
                      </Link>
                    )
                  )
                }
              />
            );
          })}
        </div>
      )}

      <RescheduleModal appointment={moving} onClose={() => setMoving(null)} onDone={replace} />
      <ReasonModal appointment={cancelling} onClose={() => setCancelling(null)} onDone={replace} />
    </div>
  );
}
