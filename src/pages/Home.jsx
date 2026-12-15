import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/client';
import useApi from '../hooks/useApi';
import { useAuth } from '../context/AuthContext';
import BarberCard from '../components/BarberCard';
import { Button, Icon, SkeletonCards } from '../components/ui';

function HeroVisual() {
  const slots = ['10:00', '10:30', '11:00', '11:30', '12:00', '14:00', '14:30', '15:00'];
  const taken = new Set(['10:30', '12:00', '14:30']);
  return (
    <div className="hero-visual" aria-hidden="true">
      <div className="hv-card hv-main">
        <div className="row">
          <span className="avatar tile" style={{ '--av': '#24344d', width: 46, height: 46 }}>
            F
          </span>
          <div>
            <div className="serif" style={{ fontSize: 24, lineHeight: 1.1 }}>
              Fade Factory
            </div>
            <div className="open-pill" style={{ marginTop: 4 }}>
              Open until 6:00 PM
            </div>
          </div>
        </div>
        <div className="row" style={{ gap: 6 }}>
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((d, i) => (
            <div
              key={d}
              className="cal-day"
              style={{
                flex: 1,
                aspectRatio: 'auto',
                height: 56,
                border: '1px solid var(--line)',
                ...(i === 3 ? { background: 'var(--ink)', color: 'var(--paper)' } : {}),
              }}
            >
              <div style={{ textAlign: 'center', lineHeight: 1.2 }}>
                <div style={{ fontSize: 11, opacity: 0.7 }}>{d}</div>
                {15 + i}
              </div>
            </div>
          ))}
        </div>
        <div className="slots" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
          {slots.map((s) => (
            <span
              key={s}
              className={`slot ${s === '14:00' ? 'selected' : ''}`}
              style={{ display: 'grid', placeItems: 'center', ...(taken.has(s) ? { borderStyle: 'dashed', color: '#c2b6a8', textDecoration: 'line-through' } : {}) }}
            >
              {s}
            </span>
          ))}
        </div>
      </div>
      <div className="hv-card hv-ticket">
        <div className="eyebrow" style={{ color: '#d9a85d' }}>
          Confirmed
        </div>
        <div className="serif" style={{ marginTop: 8 }}>
          Skin Fade
        </div>
        <div style={{ color: '#b6aa9c', fontSize: 14 }}>Thursday, 2:00 PM · 45 min</div>
        <div className="hv-perf" />
        <div className="row" style={{ justifyContent: 'space-between', fontSize: 14 }}>
          <span style={{ color: '#b6aa9c' }}>Fade Factory, Lahore</span>
          <strong>PKR 1,200</strong>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const { data, loading } = useApi(() => api.get('/barbers').then((r) => r.data), []);
  const featured = data?.barbers?.slice(0, 3) || [];

  const search = (e) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (q.trim()) p.set('q', q.trim());
    if (city) p.set('city', city);
    navigate(`/barbers${p.toString() ? `?${p}` : ''}`);
  };

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <div className="eyebrow">Barber appointments, sorted</div>
            <h1 className="display" style={{ marginTop: 16 }}>
              Your chair,
              <br />
              <em>reserved.</em>
            </h1>
            <p className="hero-lede">
              See real openings at barbershops near you and lock in a time in under a minute. No calls, no waiting
              around, no double bookings.
            </p>
            <form className="search-bar" onSubmit={search} role="search">
              <label className="seg">
                <Icon name="search" />
                <span className="sr-only">Service or barber</span>
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Skin fade, beard trim, shop name" />
              </label>
              <label className="seg" style={{ maxWidth: 180 }}>
                <Icon name="pin" />
                <span className="sr-only">City</span>
                <select value={city} onChange={(e) => setCity(e.target.value)}>
                  <option value="">Any city</option>
                  {(data?.cities || []).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <Button type="submit" variant="accent">
                Find a chair
              </Button>
            </form>
            <div className="hero-points">
              <span>
                <Icon name="check" />
                Live availability
              </span>
              <span>
                <Icon name="check" />
                Free to book
              </span>
              <span>
                <Icon name="check" />
                Reschedule online
              </span>
            </div>
          </div>
          <HeroVisual />
        </div>
      </section>

      <section className="how" id="how">
        <div className="container">
          <div className="how-grid">
            {[
              ['01', 'Choose your barber', 'Browse shops, compare services and prices, and see who is open today.'],
              ['02', 'Pick a free slot', 'Only real openings are shown. The moment you book, the slot is yours.'],
              ['03', 'Show up sharp', 'Get a confirmation right away. Plans change? Reschedule in two taps.'],
            ].map(([n, t, d]) => (
              <div key={n} className="how-step">
                <div className="how-num">{n}</div>
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <div className="eyebrow">On ClipBook</div>
              <h2 style={{ marginTop: 10 }}>Barbers taking bookings</h2>
            </div>
            <span className="spacer" />
            <Link to="/barbers" className="btn btn-secondary">
              <span>See all barbers</span>
              <Icon name="arrowRight" />
            </Link>
          </div>
          <div className="barber-grid stagger">
            {loading ? (
              <SkeletonCards count={3} height={280} />
            ) : featured.length ? (
              featured.map((b) => <BarberCard key={b.id} barber={b} />)
            ) : (
              <p className="muted">New shops are joining soon.</p>
            )}
          </div>
        </div>
      </section>

      {(!user || user.role === 'barber') && (
        <section className="pro-band">
          <div className="container pro-grid">
            <div>
              <div className="eyebrow" style={{ color: '#d9a85d' }}>
                For barbers
              </div>
              <h2 style={{ marginTop: 14 }}>
                Fill your chair,
                <br />
                <em>not your inbox.</em>
              </h2>
              <p style={{ marginTop: 18, maxWidth: 440 }}>
                Publish your hours once and let clients book themselves in. You stay in control of every slot.
              </p>
              <Link to={user ? '/barber' : '/register?role=barber'} className="btn btn-accent btn-lg" style={{ marginTop: 28 }}>
                <span>{user ? 'Open your dashboard' : 'List your shop free'}</span>
                <Icon name="arrowRight" />
              </Link>
            </div>
            <div className="pro-features">
              {[
                ['clock', 'Your hours, your rules', 'Set working days, opening times and slot length.'],
                ['pause', 'Time off in seconds', 'Block a lunch break or a full week away.'],
                ['checkCircle', 'Approve or auto-confirm', 'Review each request or let bookings flow straight in.'],
                ['calendar', 'Week at a glance', 'A clean calendar of who is in your chair and when.'],
              ].map(([i, t, d]) => (
                <div key={t} className="pro-feature">
                  <Icon name={i} />
                  <h3>{t}</h3>
                  <p>{d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
