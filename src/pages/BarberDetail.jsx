import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import api from '../api/client';
import useApi from '../hooks/useApi';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import SlotPicker from '../components/SlotPicker';
import { Alert, Avatar, Badge, Button, EmptyState, Field, Icon, Modal, Skeleton, Textarea } from '../components/ui';
import { DAYS, fmtDate, fmtDuration, fmtTime, openStatus } from '../lib/format';

const draftKey = (id) => `clipbook:draft:${id}`;

function Summary({ barber, service, pick, onBook, booking, user, cutoff, className = '' }) {
  const { formatMoney } = useSettings();
  const ready = service && pick.date && pick.startTime;
  const blocked = user && user.role !== 'customer';
  return (
    <aside className={`summary ${className}`}>
      <div className="summary-top">
        <div className="eyebrow" style={{ color: '#d9a85d' }}>
          Your booking
        </div>
        <div className="serif" style={{ fontSize: 28, marginTop: 6, lineHeight: 1.1 }}>
          {barber.shopName}
        </div>
        <div style={{ marginTop: 14 }}>
          <div className="summary-row">
            <span>Service</span>
            <span>{service?.name || 'Not selected'}</span>
          </div>
          <div className="summary-row">
            <span>Date</span>
            <span>{pick.date ? fmtDate(pick.date) : 'Not selected'}</span>
          </div>
          <div className="summary-row">
            <span>Time</span>
            <span className="tnum">{pick.startTime ? `${fmtTime(pick.startTime)} to ${fmtTime(pick.endTime)}` : 'Not selected'}</span>
          </div>
          {service && (
            <div className="summary-row" style={{ borderBottom: 0 }}>
              <span>Duration</span>
              <span>{fmtDuration(service.durationMinutes)}</span>
            </div>
          )}
        </div>
      </div>
      <div className="summary-perf" />
      <div className="summary-bottom">
        <div className="summary-total">
          <span style={{ color: '#b6aa9c' }}>Pay at the shop</span>
          <strong className="tnum">{service ? formatMoney(service.price) : '-'}</strong>
        </div>
        {blocked ? (
          <Alert tone="warn">Sign in with a customer account to book.</Alert>
        ) : (
          <Button variant="accent" size="lg" block disabled={!ready} loading={booking} onClick={onBook}>
            {!ready ? 'Choose a service and time' : user ? 'Confirm booking' : 'Sign in to book'}
          </Button>
        )}
        <p className="policy">
          {barber.autoConfirm ? 'Instant confirmation. ' : 'The barber confirms each request. '}
          Free changes up to {cutoff} h before.
        </p>
      </div>
    </aside>
  );
}

export default function BarberDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { settings, formatMoney } = useSettings();
  const toast = useToast();

  const { data, loading, error, reload } = useApi(() => api.get(`/barbers/${id}`).then((r) => r.data), [id]);
  const barber = data?.barber;

  const [serviceId, setServiceId] = useState(null);
  const [pick, setPick] = useState({ date: null, startTime: null });
  const [notes, setNotes] = useState('');
  const [booking, setBooking] = useState(false);
  const [bookError, setBookError] = useState('');
  const [done, setDone] = useState(null);
  const [pickerKey, setPickerKey] = useState(0);

  // Restore a draft saved before the sign-in redirect
  useEffect(() => {
    const raw = sessionStorage.getItem(draftKey(id));
    if (!raw) return;
    try {
      const d = JSON.parse(raw);
      setServiceId(d.serviceId);
      setPick({ date: d.date, startTime: d.startTime, endTime: d.endTime });
      setNotes(d.notes || '');
    } catch {
      /* ignore */
    }
    sessionStorage.removeItem(draftKey(id));
  }, [id]);

  const service = barber?.services.find((s) => s._id === serviceId);

  const book = async () => {
    if (!user) {
      sessionStorage.setItem(draftKey(id), JSON.stringify({ serviceId, ...pick, notes }));
      navigate('/login', { state: { from: location.pathname } });
      return;
    }
    setBooking(true);
    setBookError('');
    try {
      const { data: res } = await api.post('/appointments', {
        barberId: id,
        serviceId,
        date: pick.date,
        startTime: pick.startTime,
        notes,
      });
      setDone(res.appointment);
      window.dispatchEvent(new Event('notifications:refresh'));
    } catch (e) {
      setBookError(e.message);
      toast.error(e.message);
      // Slot probably got taken: refresh availability and clear the time
      if (e.status === 409 || e.status === 400) {
        setPick((p) => ({ date: p.date, startTime: null }));
        setPickerKey((k) => k + 1);
      }
    } finally {
      setBooking(false);
    }
  };

  if (loading) {
    return (
      <div className="container" style={{ paddingTop: 36 }}>
        <div className="row" style={{ gap: 24 }}>
          <Skeleton w={84} h={84} r={22} />
          <div className="stack" style={{ flex: 1, gap: 10 }}>
            <Skeleton w="40%" h={44} />
            <Skeleton w="25%" />
          </div>
        </div>
        <div className="book-layout">
          <Skeleton h={420} r={18} />
          <Skeleton h={360} r={24} />
        </div>
      </div>
    );
  }

  if (error || !barber) {
    return (
      <div className="container" style={{ paddingTop: 48 }}>
        <div className="card">
          <EmptyState
            icon="scissors"
            title="Barber not found"
            action={
              <div className="row">
                <Button variant="secondary" onClick={() => reload()}>
                  Try again
                </Button>
                <Link to="/barbers" className="btn">
                  Browse barbers
                </Link>
              </div>
            }
          >
            {error || 'This shop may have closed its bookings.'}
          </EmptyState>
        </div>
      </div>
    );
  }

  const status = openStatus(barber.workingHours);
  const todayDow = new Date().getDay();
  const step = !service ? 1 : !pick.startTime ? 2 : 3;
  const cutoff = data.booking?.cancellationCutoffHours ?? settings.cancellationCutoffHours;

  return (
    <div className="with-book-bar">
      <section className="profile-hero">
        <div className="container">
          <Link to="/barbers" className="back-link">
            <Icon name="arrowLeft" />
            All barbers
          </Link>
          <div className="profile-hero-inner">
            <Avatar name={barber.shopName} tile size="lg" />
            <div style={{ flex: 1, minWidth: 260 }}>
              <h1 className="display">{barber.shopName}</h1>
              <div className="row wrap" style={{ marginTop: 10, gap: 8 }}>
                <span className="meta-line">
                  <Icon name="user" />
                  {barber.name}
                </span>
                {barber.city && (
                  <span className="meta-line">
                    <Icon name="pin" />
                    {[barber.address, barber.city].filter(Boolean).join(', ')}
                  </span>
                )}
                <span className={`open-pill ${status.open ? '' : 'closed'}`}>{status.label}</span>
              </div>
              <div className="row wrap" style={{ marginTop: 14, gap: 6 }}>
                <Badge tone={barber.autoConfirm ? 'green' : 'brass'}>
                  {barber.autoConfirm ? 'Instant confirmation' : 'Confirms each request'}
                </Badge>
                {barber.completedCount > 0 && (
                  <Badge plain>
                    {barber.completedCount} appointment{barber.completedCount === 1 ? '' : 's'} completed
                  </Badge>
                )}
                {barber.specialties?.map((s) => (
                  <span key={s} className="chip">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="container book-layout">
        <div>
          <section className={`card step ${step === 1 ? 'current' : 'done'}`}>
            <div className="step-head">
              <span className="step-num">{step > 1 ? <Icon name="check" width={14} height={14} /> : 1}</span>
              <h2>Choose a service</h2>
            </div>
            <div className="step-body">
              {barber.services.length ? (
                <div className="service-list" role="radiogroup" aria-label="Services">
                  {barber.services.map((s) => (
                    <button
                      key={s._id}
                      type="button"
                      role="radio"
                      aria-checked={serviceId === s._id}
                      className={`service-opt ${serviceId === s._id ? 'selected' : ''}`}
                      onClick={() => {
                        setServiceId(s._id);
                        setPick((p) => ({ date: p.date, startTime: null }));
                      }}
                    >
                      <span className="radio" />
                      <span style={{ minWidth: 0 }}>
                        <strong>{s.name}</strong>
                        <span className="muted small" style={{ display: 'block' }}>
                          {fmtDuration(s.durationMinutes)}
                          {s.description ? ` · ${s.description}` : ''}
                        </span>
                      </span>
                      <span className="price">{formatMoney(s.price)}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <EmptyState icon="scissors" title="No services yet">
                  This barber has not published any services.
                </EmptyState>
              )}
            </div>
          </section>

          <section className={`card step ${step === 2 ? 'current' : step > 2 ? 'done' : ''}`}>
            <div className="step-head">
              <span className="step-num">{step > 2 ? <Icon name="check" width={14} height={14} /> : 2}</span>
              <h2>Pick a date and time</h2>
            </div>
            <div className="step-body">
              {service ? (
                <SlotPicker
                  key={pickerKey}
                  barberId={id}
                  serviceId={serviceId}
                  workingHours={barber.workingHours}
                  maxDate={data.booking?.lastBookableDate}
                  value={pick}
                  onChange={(p) => {
                    setPick(p);
                    setBookError('');
                  }}
                />
              ) : (
                <p className="muted">Choose a service first so we can show times that fit.</p>
              )}
            </div>
          </section>

          <section className={`card step ${step === 3 ? 'current' : ''}`}>
            <div className="step-head">
              <span className="step-num">3</span>
              <h2>Anything the barber should know?</h2>
            </div>
            <div className="step-body stack">
              <Field label="Notes" hint="Optional. Style references, allergies, or other requests.">
                <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} rows={3} />
              </Field>
              {bookError && <Alert tone="error">{bookError}</Alert>}
            </div>
          </section>

          <section className="grid-2-even section-gap">
            <div className="card card-pad">
              <h3 style={{ fontSize: 16, marginBottom: 10 }}>About</h3>
              <p className="muted">{barber.bio || 'This barber has not added a bio yet.'}</p>
              {barber.phone && (
                <p className="meta-line" style={{ marginTop: 14 }}>
                  <Icon name="phone" />
                  {barber.phone}
                </p>
              )}
            </div>
            <div className="card card-pad">
              <h3 style={{ fontSize: 16, marginBottom: 6 }}>Opening hours</h3>
              <table className="hours-table">
                <tbody>
                  {[1, 2, 3, 4, 5, 6, 0].map((d) => {
                    const h = barber.workingHours.find((x) => x.day === d);
                    return (
                      <tr key={d} className={d === todayDow ? 'today' : ''}>
                        <td>{DAYS[d]}</td>
                        <td className={h?.isOpen ? '' : 'muted'}>
                          {h?.isOpen ? `${fmtTime(h.openTime)} to ${fmtTime(h.closeTime)}` : 'Closed'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <Summary
          className="summary-desktop"
          barber={barber}
          service={service}
          pick={pick}
          onBook={book}
          booking={booking}
          user={user}
          cutoff={cutoff}
        />
      </div>

      <div className="mobile-book-bar">
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 600 }}>{service ? service.name : 'Choose a service'}</div>
          <div className="small" style={{ color: '#b6aa9c' }}>
            {pick.startTime ? `${fmtDate(pick.date)} · ${fmtTime(pick.startTime)}` : 'Then pick a time'}
            {service ? ` · ${formatMoney(service.price)}` : ''}
          </div>
        </div>
        <Button
          variant="accent"
          disabled={!service || !pick.startTime || (user && user.role !== 'customer')}
          loading={booking}
          onClick={book}
        >
          {user ? 'Book' : 'Sign in to book'}
        </Button>
      </div>

      <Modal
        open={Boolean(done)}
        onClose={() => navigate('/appointments')}
        label="Booking result"
        footer={
          <>
            <Button variant="secondary" onClick={() => { setDone(null); setPick({ date: null, startTime: null }); setServiceId(null); setNotes(''); }}>
              Book another
            </Button>
            <Button onClick={() => navigate('/appointments')}>View my appointments</Button>
          </>
        }
      >
        {done && (
          <div className="success-ticket">
            <div className="success-check">
              <Icon name="check" />
            </div>
            <h2 className="serif" style={{ fontSize: 34 }}>
              {done.status === 'pending' ? 'Request sent' : 'You are booked in'}
            </h2>
            <p className="muted" style={{ marginTop: 8 }}>
              {done.service?.name} at {barber.shopName}
              <br />
              <strong style={{ color: 'var(--ink)' }}>
                {fmtDate(done.date)} at {fmtTime(done.startTime)}
              </strong>
            </p>
            <p className="small muted" style={{ marginTop: 14 }}>
              {done.status === 'pending'
                ? 'The barber will confirm shortly. We will notify you as soon as they do.'
                : 'A confirmation has been added to your notifications.'}
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
