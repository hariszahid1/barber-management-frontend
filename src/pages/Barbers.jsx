import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';

export default function Barbers() {
  const [barbers, setBarbers] = useState([]);
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/barbers', { params: { q: q || undefined, city: city || undefined } });
      setBarbers(data.barbers);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section>
      <h1 className="page-title">Find a barber</h1>
      <p className="page-sub">Browse shops, services, and open chairs.</p>

      <form
        className="card form"
        style={{ marginBottom: '1rem' }}
        onSubmit={(e) => {
          e.preventDefault();
          load();
        }}
      >
        <div className="grid grid-2">
          <label>
            Search
            <input
              placeholder="Name, shop, specialty"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
          <label>
            City
            <input placeholder="Lahore, Islamabad…" value={city} onChange={(e) => setCity(e.target.value)} />
          </label>
        </div>
        <button className="btn btn-dark" type="submit">
          Search
        </button>
      </form>

      {error && <div className="alert">{error}</div>}
      {loading ? (
        <div className="page-center">Loading barbers…</div>
      ) : barbers.length === 0 ? (
        <div className="card">No barbers found.</div>
      ) : (
        <div className="grid grid-3">
          {barbers.map((barber) => (
            <article key={barber.id} className="card">
              <h3>{barber.shopName}</h3>
              <p className="muted small">{barber.name}{barber.city ? ` · ${barber.city}` : ''}</p>
              <p className="small">{barber.bio || 'Professional cuts and grooming.'}</p>
              <div className="chip-row">
                {(barber.specialties || []).slice(0, 3).map((s) => (
                  <span className="chip" key={s}>
                    {s}
                  </span>
                ))}
              </div>
              <div className="chip-row">
                {(barber.services || []).slice(0, 2).map((s) => (
                  <span className="chip" key={s._id}>
                    {s.name} · Rs {s.price}
                  </span>
                ))}
              </div>
              <div style={{ marginTop: '1rem' }}>
                <Link className="btn btn-primary" to={`/barbers/${barber.id}`}>
                  View & book
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
