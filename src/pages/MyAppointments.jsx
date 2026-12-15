import { useEffect, useState } from 'react';
import api from '../api/client';

export default function MyAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [rescheduleId, setRescheduleId] = useState(null);
  const [rescheduleForm, setRescheduleForm] = useState({ date: '', startTime: '' });

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/appointments/mine');
      setAppointments(data.appointments);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const cancel = async (id) => {
    try {
      await api.patch(`/appointments/${id}/status`, { status: 'cancelled' });
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const submitReschedule = async (e) => {
    e.preventDefault();
    try {
      await api.patch(`/appointments/${rescheduleId}/reschedule`, rescheduleForm);
      setRescheduleId(null);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <div className="page-center">Loading appointments…</div>;

  return (
    <section>
      <h1 className="page-title">My appointments</h1>
      <p className="page-sub">Upcoming and past bookings.</p>
      {error && <div className="alert">{error}</div>}

      {appointments.length === 0 ? (
        <div className="card">No appointments yet.</div>
      ) : (
        <div className="list-stack">
          {appointments.map((a) => (
            <article key={a._id} className="card">
              <div className="row-between">
                <div>
                  <h3>{a.service?.name}</h3>
                  <p className="muted small">
                    with {a.barber?.name} · {a.date} · {a.startTime}–{a.endTime}
                  </p>
                  {a.notes && <p className="small">{a.notes}</p>}
                </div>
                <span className={`badge badge-${a.status}`}>{a.status}</span>
              </div>

              {['pending', 'confirmed'].includes(a.status) && (
                <div className="btn-row" style={{ marginTop: '0.9rem' }}>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => {
                      setRescheduleId(a._id);
                      setRescheduleForm({ date: a.date, startTime: a.startTime });
                    }}
                  >
                    Reschedule
                  </button>
                  <button type="button" className="btn btn-danger" onClick={() => cancel(a._id)}>
                    Cancel
                  </button>
                </div>
              )}

              {rescheduleId === a._id && (
                <form className="form" style={{ marginTop: '1rem' }} onSubmit={submitReschedule}>
                  <div className="grid grid-2">
                    <label>
                      New date
                      <input
                        type="date"
                        value={rescheduleForm.date}
                        onChange={(e) =>
                          setRescheduleForm((p) => ({ ...p, date: e.target.value }))
                        }
                        required
                      />
                    </label>
                    <label>
                      New time (HH:mm)
                      <input
                        placeholder="10:00"
                        value={rescheduleForm.startTime}
                        onChange={(e) =>
                          setRescheduleForm((p) => ({ ...p, startTime: e.target.value }))
                        }
                        required
                      />
                    </label>
                  </div>
                  <div className="btn-row">
                    <button className="btn btn-primary" type="submit">
                      Save
                    </button>
                    <button
                      className="btn btn-ghost"
                      type="button"
                      onClick={() => setRescheduleId(null)}
                    >
                      Close
                    </button>
                  </div>
                </form>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
