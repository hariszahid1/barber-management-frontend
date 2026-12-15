import { useEffect, useState } from 'react';
import api from '../api/client';

export default function AdminDashboard() {
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [users, setUsers] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [dash, usersRes, barbersRes, appts] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/admin/users'),
        api.get('/admin/barbers'),
        api.get('/admin/appointments'),
      ]);
      setStats(dash.data.stats);
      setRecent(dash.data.recentAppointments);
      setUsers(usersRes.data.users);
      setProfiles(barbersRes.data.profiles);
      setAppointments(appts.data.appointments);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggleActive = async (id, isActive) => {
    try {
      await api.patch(`/admin/users/${id}/active`, { isActive: !isActive });
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleApproval = async (userId, isApproved) => {
    try {
      await api.patch(`/admin/barbers/${userId}/approval`, { isApproved: !isApproved });
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <div className="page-center">Loading admin…</div>;

  return (
    <section>
      <h1 className="page-title">Admin</h1>
      <p className="page-sub">Monitor users, barbers, and appointments.</p>
      {error && <div className="alert">{error}</div>}

      <div className="tabs">
        {['overview', 'users', 'barbers', 'appointments'].map((t) => (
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

      {tab === 'overview' && stats && (
        <>
          <div className="stats">
            <div className="stat">
              <strong>{stats.customers}</strong>
              <span>Customers</span>
            </div>
            <div className="stat">
              <strong>{stats.barbers}</strong>
              <span>Barbers</span>
            </div>
            <div className="stat">
              <strong>{stats.appointments}</strong>
              <span>Appointments</span>
            </div>
            <div className="stat">
              <strong>{stats.confirmedToday}</strong>
              <span>Active today</span>
            </div>
          </div>
          <div className="card">
            <h3>Recent appointments</h3>
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Barber</th>
                  <th>Service</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((a) => (
                  <tr key={a._id}>
                    <td>
                      {a.date} {a.startTime}
                    </td>
                    <td>{a.customer?.name}</td>
                    <td>{a.barber?.name}</td>
                    <td>{a.service?.name}</td>
                    <td>
                      <span className={`badge badge-${a.status}`}>{a.status}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'users' && (
        <div className="card">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>{u.role}</td>
                  <td>{u.isActive ? 'Active' : 'Inactive'}</td>
                  <td>
                    {u.role !== 'admin' && (
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => toggleActive(u._id, u.isActive)}
                      >
                        {u.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'barbers' && (
        <div className="list-stack">
          {profiles.map((p) => (
            <article key={p._id} className="card row-between">
              <div>
                <h3>{p.shopName}</h3>
                <p className="muted small">
                  {p.user?.name} · {p.city || 'No city'} · {p.serviceCount} services
                </p>
              </div>
              <div className="btn-row">
                <span className="badge">{p.isApproved ? 'approved' : 'pending'}</span>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => toggleApproval(p.user?._id, p.isApproved)}
                >
                  {p.isApproved ? 'Unapprove' : 'Approve'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {tab === 'appointments' && (
        <div className="card">
          <table className="table">
            <thead>
              <tr>
                <th>When</th>
                <th>Customer</th>
                <th>Barber</th>
                <th>Service</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((a) => (
                <tr key={a._id}>
                  <td>
                    {a.date} {a.startTime}–{a.endTime}
                  </td>
                  <td>{a.customer?.name}</td>
                  <td>{a.barber?.name}</td>
                  <td>{a.service?.name}</td>
                  <td>
                    <span className={`badge badge-${a.status}`}>{a.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
