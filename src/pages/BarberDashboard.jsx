import { useEffect, useState } from 'react';
import api from '../api/client';

const emptyService = { name: '', description: '', durationMinutes: 30, price: 500 };

export default function BarberDashboard() {
  const [tab, setTab] = useState('appointments');
  const [profile, setProfile] = useState(null);
  const [services, setServices] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [serviceForm, setServiceForm] = useState(emptyService);
  const [blockForm, setBlockForm] = useState({
    date: '',
    startTime: '',
    endTime: '',
    reason: 'Unavailable',
  });
  const [profileForm, setProfileForm] = useState({
    shopName: '',
    bio: '',
    city: '',
    address: '',
    specialties: '',
    slotDurationMinutes: 30,
  });
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [profileRes, servicesRes, appointmentsRes] = await Promise.all([
        api.get('/barbers/me/profile'),
        api.get('/services'),
        api.get('/appointments/mine'),
      ]);
      const p = profileRes.data.profile;
      setProfile(p);
      setServices(servicesRes.data.services);
      setAppointments(appointmentsRes.data.appointments);
      setProfileForm({
        shopName: p.shopName || '',
        bio: p.bio || '',
        city: p.city || '',
        address: p.address || '',
        specialties: (p.specialties || []).join(', '),
        slotDurationMinutes: p.slotDurationMinutes || 30,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const saveProfile = async (e) => {
    e.preventDefault();
    setMessage('');
    try {
      await api.put('/barbers/me/profile', {
        ...profileForm,
        specialties: profileForm.specialties
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        slotDurationMinutes: Number(profileForm.slotDurationMinutes),
      });
      setMessage('Profile updated.');
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const addService = async (e) => {
    e.preventDefault();
    try {
      await api.post('/services', {
        ...serviceForm,
        durationMinutes: Number(serviceForm.durationMinutes),
        price: Number(serviceForm.price),
      });
      setServiceForm(emptyService);
      setMessage('Service added.');
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const removeService = async (id) => {
    try {
      await api.delete(`/services/${id}`);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const setStatus = async (id, status) => {
    try {
      await api.patch(`/appointments/${id}/status`, { status });
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const addBlock = async (e) => {
    e.preventDefault();
    try {
      await api.post('/barbers/me/blocked-slots', blockForm);
      setBlockForm({ date: '', startTime: '', endTime: '', reason: 'Unavailable' });
      setMessage('Time blocked.');
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const removeBlock = async (slotId) => {
    try {
      await api.delete(`/barbers/me/blocked-slots/${slotId}`);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <div className="page-center">Loading dashboard…</div>;

  return (
    <section>
      <h1 className="page-title">Barber dashboard</h1>
      <p className="page-sub">{profile?.shopName} · manage schedule and bookings</p>

      {error && <div className="alert">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <div className="tabs">
        {['appointments', 'services', 'profile', 'blocked'].map((t) => (
          <button
            key={t}
            type="button"
            className={`tab ${tab === t ? 'active' : ''}`}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'appointments' && (
        <div className="list-stack">
          {appointments.length === 0 && <div className="card">No appointments yet.</div>}
          {appointments.map((a) => (
            <article key={a._id} className="card">
              <div className="row-between">
                <div>
                  <h3>{a.service?.name}</h3>
                  <p className="muted small">
                    {a.customer?.name} · {a.date} · {a.startTime}–{a.endTime}
                  </p>
                </div>
                <span className={`badge badge-${a.status}`}>{a.status}</span>
              </div>
              {['pending', 'confirmed'].includes(a.status) && (
                <div className="btn-row" style={{ marginTop: '0.8rem' }}>
                  <button type="button" className="btn btn-ghost" onClick={() => setStatus(a._id, 'completed')}>
                    Mark completed
                  </button>
                  <button type="button" className="btn btn-danger" onClick={() => setStatus(a._id, 'cancelled')}>
                    Cancel
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {tab === 'services' && (
        <div className="grid grid-2">
          <form className="card form" onSubmit={addService}>
            <h3>Add service</h3>
            <label>
              Name
              <input
                value={serviceForm.name}
                onChange={(e) => setServiceForm((p) => ({ ...p, name: e.target.value }))}
                required
              />
            </label>
            <label>
              Description
              <textarea
                value={serviceForm.description}
                onChange={(e) => setServiceForm((p) => ({ ...p, description: e.target.value }))}
              />
            </label>
            <div className="grid grid-2">
              <label>
                Duration (min)
                <input
                  type="number"
                  min="15"
                  value={serviceForm.durationMinutes}
                  onChange={(e) =>
                    setServiceForm((p) => ({ ...p, durationMinutes: e.target.value }))
                  }
                  required
                />
              </label>
              <label>
                Price
                <input
                  type="number"
                  min="0"
                  value={serviceForm.price}
                  onChange={(e) => setServiceForm((p) => ({ ...p, price: e.target.value }))}
                  required
                />
              </label>
            </div>
            <button className="btn btn-primary" type="submit">
              Add service
            </button>
          </form>

          <div className="list-stack">
            {services.map((s) => (
              <article key={s._id} className="card row-between">
                <div>
                  <h3>{s.name}</h3>
                  <p className="muted small">
                    {s.durationMinutes} min · Rs {s.price} · {s.isActive ? 'active' : 'inactive'}
                  </p>
                </div>
                {s.isActive && (
                  <button type="button" className="btn btn-danger" onClick={() => removeService(s._id)}>
                    Deactivate
                  </button>
                )}
              </article>
            ))}
          </div>
        </div>
      )}

      {tab === 'profile' && (
        <form className="card form" onSubmit={saveProfile}>
          <h3>Shop profile</h3>
          <label>
            Shop name
            <input
              value={profileForm.shopName}
              onChange={(e) => setProfileForm((p) => ({ ...p, shopName: e.target.value }))}
              required
            />
          </label>
          <label>
            Bio
            <textarea
              value={profileForm.bio}
              onChange={(e) => setProfileForm((p) => ({ ...p, bio: e.target.value }))}
            />
          </label>
          <div className="grid grid-2">
            <label>
              City
              <input
                value={profileForm.city}
                onChange={(e) => setProfileForm((p) => ({ ...p, city: e.target.value }))}
              />
            </label>
            <label>
              Slot duration (min)
              <input
                type="number"
                min="15"
                value={profileForm.slotDurationMinutes}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, slotDurationMinutes: e.target.value }))
                }
              />
            </label>
          </div>
          <label>
            Address
            <input
              value={profileForm.address}
              onChange={(e) => setProfileForm((p) => ({ ...p, address: e.target.value }))}
            />
          </label>
          <label>
            Specialties (comma separated)
            <input
              value={profileForm.specialties}
              onChange={(e) => setProfileForm((p) => ({ ...p, specialties: e.target.value }))}
            />
          </label>
          <button className="btn btn-primary" type="submit">
            Save profile
          </button>
        </form>
      )}

      {tab === 'blocked' && (
        <div className="grid grid-2">
          <form className="card form" onSubmit={addBlock}>
            <h3>Block time</h3>
            <label>
              Date
              <input
                type="date"
                value={blockForm.date}
                onChange={(e) => setBlockForm((p) => ({ ...p, date: e.target.value }))}
                required
              />
            </label>
            <div className="grid grid-2">
              <label>
                Start
                <input
                  placeholder="13:00"
                  value={blockForm.startTime}
                  onChange={(e) => setBlockForm((p) => ({ ...p, startTime: e.target.value }))}
                  required
                />
              </label>
              <label>
                End
                <input
                  placeholder="14:00"
                  value={blockForm.endTime}
                  onChange={(e) => setBlockForm((p) => ({ ...p, endTime: e.target.value }))}
                  required
                />
              </label>
            </div>
            <label>
              Reason
              <input
                value={blockForm.reason}
                onChange={(e) => setBlockForm((p) => ({ ...p, reason: e.target.value }))}
              />
            </label>
            <button className="btn btn-primary" type="submit">
              Block slot
            </button>
          </form>

          <div className="list-stack">
            {(profile?.blockedSlots || []).length === 0 && (
              <div className="card">No blocked times.</div>
            )}
            {(profile?.blockedSlots || []).map((slot) => (
              <article key={slot._id} className="card row-between">
                <div>
                  <strong>
                    {slot.date} · {slot.startTime}–{slot.endTime}
                  </strong>
                  <div className="muted small">{slot.reason}</div>
                </div>
                <button type="button" className="btn btn-danger" onClick={() => removeBlock(slot._id)}>
                  Remove
                </button>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
