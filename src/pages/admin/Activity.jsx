import { useState } from 'react';
import api from '../../api/client';
import useApi from '../../hooks/useApi';
import { Alert, Badge, EmptyState, Icon, PageHeader, Skeleton, Tabs } from '../../components/ui';
import { timeAgo } from '../../lib/format';

export const feedTone = (action = '') => {
  if (/cancelled|rejected|suspended|deactivated|unlisted/.test(action)) return { tone: 'red', icon: 'xCircle' };
  if (/booked|approved|activated|confirmed/.test(action)) return { tone: 'green', icon: 'checkCircle' };
  if (/completed/.test(action)) return { tone: 'blue', icon: 'check' };
  if (/rescheduled|time_blocked/.test(action)) return { tone: 'amber', icon: 'calendar' };
  if (/registered/.test(action)) return { tone: 'blue', icon: 'user' };
  if (/settings/.test(action)) return { tone: '', icon: 'settings' };
  return { tone: '', icon: 'activity' };
};

const FILTERS = [
  { value: '', label: 'All' },
  { value: 'appointment', label: 'Appointments' },
  { value: 'user', label: 'Accounts' },
  { value: 'barber', label: 'Barbers' },
  { value: 'settings', label: 'Settings' },
];

export default function AdminActivity() {
  const [filter, setFilter] = useState('');
  const { data, loading, error, reload } = useApi(
    () => api.get('/admin/activity', { params: { action: filter || undefined, limit: 200 } }).then((r) => r.data.activity),
    [filter]
  );

  return (
    <>
      <PageHeader
        title="Activity"
        subtitle="An audit trail of bookings, account changes and configuration updates."
        actions={<Tabs value={filter} onChange={setFilter} items={FILTERS} />}
      />
      <section className="card">
        {error ? (
          <div className="card-body">
            <Alert tone="error" onRetry={reload}>
              {error}
            </Alert>
          </div>
        ) : loading ? (
          <div className="card-body stack">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} h={40} />
            ))}
          </div>
        ) : !data?.length ? (
          <EmptyState icon="activity" title="Nothing logged yet">
            Activity appears here as people book, change appointments and manage accounts.
          </EmptyState>
        ) : (
          data.map((e) => {
            const t = feedTone(e.action);
            return (
              <div key={e._id} className="feed-item">
                <span className={`feed-icon ${t.tone}`}>
                  <Icon name={t.icon} />
                </span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div>{e.message}</div>
                  <div className="row wrap muted small" style={{ gap: 8, marginTop: 4 }}>
                    <Badge plain>{e.actorRole}</Badge>
                    <code style={{ fontSize: 12 }}>{e.action}</code>
                  </div>
                </div>
                <span className="muted small" title={new Date(e.createdAt).toLocaleString()} style={{ whiteSpace: 'nowrap' }}>
                  {timeAgo(e.createdAt)}
                </span>
              </div>
            );
          })
        )}
      </section>
    </>
  );
}
