import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Home() {
  const { user } = useAuth();

  const cta =
    user?.role === 'barber' ? (
      <Link to="/barber" className="btn btn-primary">
        Open dashboard
      </Link>
    ) : user?.role === 'admin' ? (
      <Link to="/admin" className="btn btn-primary">
        Open admin
      </Link>
    ) : (
      <Link to="/barbers" className="btn btn-primary">
        Browse barbers
      </Link>
    );

  return (
    <section className="hero">
      <div className="hero-copy">
        <h1>ClipBook</h1>
        <p>Book barbers by real availability. No double bookings, no phone tag.</p>
        <div className="btn-row">
          {cta}
          {!user && (
            <Link to="/register" className="btn btn-ghost">
              Create account
            </Link>
          )}
        </div>
      </div>
      <div className="hero-panel">
        <div>
          <h2>Your chair, on your time.</h2>
          <p>Customers pick open slots. Barbers control hours, services, and blocked times.</p>
        </div>
        <div className="btn-row">
          <Link to="/login" className="btn btn-primary">
            Log in
          </Link>
          <Link to="/barbers" className="btn btn-ghost" style={{ color: '#eef3f6', borderColor: 'rgba(238,243,246,0.25)' }}>
            See barbers
          </Link>
        </div>
      </div>
    </section>
  );
}
