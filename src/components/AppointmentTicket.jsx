import { Link } from 'react-router-dom';
import { DAYS_SHORT, fmtDuration, fmtMonth, fmtTime, parseDate, relativeDay } from '../lib/format';
import { useSettings } from '../context/SettingsContext';
import { Icon, StatusBadge } from './ui';

// Ticket-style appointment card. `perspective` decides whose name we show.
export default function AppointmentTicket({ appointment: a, perspective = 'customer', featured, muted, actions }) {
  const { formatMoney } = useSettings();
  const d = parseDate(a.date);
  const title = a.service?.name || 'Appointment';
  const who =
    perspective === 'customer'
      ? a.shop?.shopName || a.barber?.name
      : perspective === 'barber'
        ? a.customer?.name
        : `${a.customer?.name} with ${a.shop?.shopName || a.barber?.name}`;

  return (
    <article className={`ticket ${featured ? 'featured' : ''} ${muted ? 'is-muted' : ''}`}>
      <div className="ticket-stub">
        <span className="ticket-month">{fmtMonth(a.date)}</span>
        <span className="ticket-day">{d.getDate()}</span>
        <span className="ticket-weekday">{DAYS_SHORT[d.getDay()]}</span>
      </div>
      <div className="ticket-body">
        <div className="row wrap" style={{ gap: 10 }}>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="ticket-title">{title}</div>
            <div className={featured ? '' : 'muted'} style={{ fontSize: 14 }}>
              {perspective === 'customer' && a.barber?._id ? (
                <Link to={`/barbers/${a.barber._id}`} className="link" style={featured ? { color: '#d9a85d' } : undefined}>
                  {who}
                </Link>
              ) : (
                who
              )}
            </div>
          </div>
          <StatusBadge status={a.status} />
        </div>
        <div className="ticket-meta">
          <span>
            <Icon name="calendar" />
            {relativeDay(a.date)}
          </span>
          <span className="tnum">
            <Icon name="clock" />
            {fmtTime(a.startTime)} to {fmtTime(a.endTime)}
          </span>
          {a.service?.durationMinutes && <span>{fmtDuration(a.service.durationMinutes)}</span>}
          {a.price != null && <span className="tnum">{formatMoney(a.price)}</span>}
          {perspective === 'customer' && a.shop?.city && (
            <span>
              <Icon name="pin" />
              {[a.shop.address, a.shop.city].filter(Boolean).join(', ')}
            </span>
          )}
          {perspective !== 'customer' && a.customer?.phone && (
            <span>
              <Icon name="phone" />
              {a.customer.phone}
            </span>
          )}
        </div>
        {a.notes && (
          <div className="small" style={{ fontStyle: 'italic', opacity: 0.85 }}>
            “{a.notes}”
          </div>
        )}
        {(a.status === 'cancelled' || a.status === 'rejected') && (
          <div className="small muted">
            {a.status === 'rejected' ? 'Declined' : 'Cancelled'} by {a.cancelledBy || 'unknown'}
            {a.cancelReason ? `: ${a.cancelReason}` : ''}
          </div>
        )}
        {actions && <div className="ticket-actions">{actions}</div>}
      </div>
    </article>
  );
}
