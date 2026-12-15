import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { homeFor, useAuth } from '../context/AuthContext';
import { Alert, Button, Field, Input } from '../components/ui';
import { Brand } from '../layouts/PublicLayout';
import AuthArt from './AuthArt';

const DEMO = [
  { label: 'Customer', email: 'customer@barber.com' },
  { label: 'Barber', email: 'hassan@barber.com' },
  { label: 'Admin', email: 'admin@barber.com' },
];

export default function Login() {
  const { login, user, loading, sessionMessage, clearSessionMessage } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) return <Navigate to={location.state?.from || homeFor(user)} replace />;

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    clearSessionMessage();
    if (!form.email || !form.password) {
      setError('Enter your email and password.');
      return;
    }
    setSubmitting(true);
    try {
      const u = await login(form.email.trim(), form.password);
      const from = location.state?.from;
      navigate(from && (u.role === 'customer' || !from.startsWith('/barbers/')) ? from : homeFor(u), { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth">
      <AuthArt
        title="Good cuts start with a <em>good booking.</em>"
        caption="Sign in to manage your chair, your clients, or your next fresh fade."
      />
      <div className="auth-panel">
        <form className="auth-form stack page-enter" onSubmit={onSubmit} noValidate>
          <Link to="/" className="hide-lg" style={{ marginBottom: 12 }} aria-label="ClipBook home">
            <Brand size={36} />
          </Link>
          <div>
            <div className="eyebrow">Welcome back</div>
            <h1 style={{ marginTop: 8 }}>Sign in</h1>
            <p className="muted" style={{ marginTop: 8 }}>
              New here?{' '}
              <Link to="/register" className="link">
                Create an account
              </Link>
            </p>
          </div>

          {(error || sessionMessage) && <Alert tone="error">{error || sessionMessage}</Alert>}

          <Field label="Email">
            <Input
              icon="mail"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
            />
          </Field>
          <Field label="Password">
            <Input
              icon="lock"
              type="password"
              autoComplete="current-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Your password"
            />
          </Field>
          <Button type="submit" size="lg" block loading={submitting}>
            Sign in
          </Button>

        </form>
      </div>
    </div>
  );
}
