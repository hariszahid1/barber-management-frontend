import { Link } from 'react-router-dom';
import { openStatus } from '../lib/format';
import { useSettings } from '../context/SettingsContext';
import { Avatar, Icon } from './ui';

export default function BarberCard({ barber: b }) {
  const { formatMoney } = useSettings();
  const status = openStatus(b.workingHours);
  return (
    <Link to={`/barbers/${b.id}`} className="barber-card">
      <div className="barber-card-top">
        <Avatar name={b.shopName} tile size="lg" />
        <div style={{ minWidth: 0 }}>
          <h3>{b.shopName}</h3>
          <div className="muted small" style={{ marginTop: 4 }}>
            by {b.name}
          </div>
          <div className={`open-pill ${status.open ? '' : 'closed'}`} style={{ marginTop: 8 }}>
            {status.label}
          </div>
        </div>
      </div>
      <div className="barber-card-body">
        {b.bio && <p className="barber-card-bio">{b.bio}</p>}
        {b.specialties?.length > 0 && (
          <div className="row wrap" style={{ gap: 6 }}>
            {b.specialties.slice(0, 3).map((s) => (
              <span key={s} className="chip">
                {s}
              </span>
            ))}
            {b.specialties.length > 3 && <span className="chip">+{b.specialties.length - 3}</span>}
          </div>
        )}
        {b.city && (
          <span className="meta-line">
            <Icon name="pin" />
            {[b.address, b.city].filter(Boolean).join(', ')}
          </span>
        )}
      </div>
      <div className="barber-card-foot">
        {b.priceFrom != null ? (
          <span>
            From <strong className="tnum">{formatMoney(b.priceFrom)}</strong>
            <span className="muted"> · {b.services.length} services</span>
          </span>
        ) : (
          <span className="muted">Services coming soon</span>
        )}
        <span className="go" aria-hidden="true">
          <Icon name="arrowRight" />
        </span>
      </div>
    </Link>
  );
}
