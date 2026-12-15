import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

const tomorrow = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  if (d.getDay() === 0) d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
};

export default function BarberDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [barber, setBarber] = useState(null);
  const [date, setDate] = useState(tomorrow());
  const [serviceId, setServiceId] = useState('');
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [notes, setNotes] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);

  const selectedService = useMemo(
    () => (barber?.services || []).find((s) => s._id === serviceId),
    [barber, serviceId]
  );

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get(`/barbers/${id}`);
        setBarber(data.barber);
        if (data.barber.services?.[0]) setServiceId(data.barber.services[0]._id);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  useEffect(() => {
    const loadSlots = async () => {
      if (!serviceId || !date) return;
      setSelectedSlot('');
      try {
        const { data } = await api.get(`/barbers/${id}/availability`, {
          params: { date, serviceId },
        });
        setSlots(data.slots || []);
      } catch (err) {
        setSlots([]);
        setError(err.message);
      }
    };
    loadSlots();
  }, [id, date, serviceId]);

  const book = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');

    if (!user) {
      navigate('/login', { state: { from: `/barbers/${id}` } });
      return;
    }
    if (user.role !== 'customer') {
      setError('Only customer accounts can book appointments.');
      return;
    }
    if (!selectedSlot) {
      setError('Select an available time slot.');
      return;
    }

    setBooking(true);
    try {
      await api.post('/appointments', {
        barberId: id,
        serviceId,
        date,
        startTime: selectedSlot,
        notes,
      });
      setMessage('Appointment booked successfully.');
      setSelectedSlot('');
      const { data } = await api.get(`/barbers/${id}/availability`, {
        params: { date, serviceId },
      });
      setSlots(data.slots || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setBooking(false);
    }
  };

  if (loading) return <div className="page-center">Loading barber…</div>;
  if (!barber) return <div className="alert">{error || 'Barber not found'}</div>;

  return (
    <section>
      <h1 className="page-title">{barber.shopName}</h1>
      <p className="page-sub">
        {barber.name}
        {barber.city ? ` · ${barber.city}` : ''}
      </p>

      <div className="grid grid-2">
        <div className="card">
          <h3>About</h3>
          <p>{barber.bio || 'Professional barber services.'}</p>
          {barber.address && <p className="muted small">{barber.address}</p>}
          <div className="chip-row">
            {(barber.specialties || []).map((s) => (
              <span className="chip" key={s}>
                {s}
              </span>
            ))}
          </div>
          <h3 style={{ marginTop: '1.25rem' }}>Services</h3>
          <div className="list-stack">
            {(barber.services || []).map((service) => (
              <div key={service._id} className="row-between">
                <div>
                  <strong>{service.name}</strong>
                  <div className="muted small">
                    {service.durationMinutes} min · {service.description}
                  </div>
                </div>
                <div>Rs {service.price}</div>
              </div>
            ))}
          </div>
        </div>

        <form className="card form" onSubmit={book}>
          <h3>Book appointment</h3>
          {error && <div className="alert">{error}</div>}
          {message && <div className="alert alert-success">{message}</div>}

          <label>
            Service
            <select value={serviceId} onChange={(e) => setServiceId(e.target.value)} required>
              {(barber.services || []).map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name} ({s.durationMinutes} min)
                </option>
              ))}
            </select>
          </label>

          <label>
            Date
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </label>

          <div>
            <div className="small muted" style={{ marginBottom: '0.5rem' }}>
              Available slots
              {selectedService ? ` · ${selectedService.durationMinutes} min` : ''}
            </div>
            <div className="slots">
              {slots.length === 0 && <span className="muted small">No slots for this day.</span>}
              {slots.map((slot) => (
                <button
                  key={slot.startTime}
                  type="button"
                  className={`slot ${slot.available ? 'available' : ''} ${
                    selectedSlot === slot.startTime ? 'selected' : ''
                  }`}
                  disabled={!slot.available}
                  onClick={() => setSelectedSlot(slot.startTime)}
                >
                  {slot.startTime}
                </button>
              ))}
            </div>
          </div>

          <label>
            Notes (optional)
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
          </label>

          <button className="btn btn-primary" type="submit" disabled={booking}>
            {booking ? 'Booking…' : user ? 'Confirm booking' : 'Log in to book'}
          </button>

          {user?.role === 'customer' && (
            <Link className="small muted" to="/my-appointments">
              View my appointments
            </Link>
          )}
        </form>
      </div>
    </section>
  );
}
