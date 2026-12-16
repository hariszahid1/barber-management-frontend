import { useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { homeFor, useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { Alert, Button, Field, Icon, Input, Textarea } from '../components/ui';
import { Brand } from '../layouts/PublicLayout';
import AuthArt from './AuthArt';

export default function Register() {
  const { register, user, loading } = useAuth();
  const { settings } = useSettings();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [role, setRole] = useState(params.get('role') === 'barber' ? 'barber' : 'customer');
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', shopName: '', city: '', address: '', bio: '' });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // register() sets the user before onSubmit's navigate runs, so this guard fires first:
  // send a just-registered account to its first-run page, not homeFor's /appointments.
  const justRegistered = useRef(false);

  if (!loading && user)
    return <Navigate to={justRegistered.current ? (user.role === 'barber' ? '/barber' : '/barbers') : homeFor(user)} replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const closed = role === 'barber' ? !settings.allowBarberRegistration : !settings.allowCustomerRegistration;

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Your name is required';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Enter a valid email';
    if (form.password.length < 6) e.password = 'Use at least 6 characters';
    if (role === 'barber' && !form.shopName.trim()) e.shopName = 'Shop name is required';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validate()) return;
    setSubmitting(true);
    try {
      justRegistered.current = true;
      await register({ ...form, role });
      navigate(role === 'barber' ? '/barber' : '/barbers', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth">
      <AuthArt
        title={role === 'barber' ? 'Fill your chair, <em>not your inbox.</em>' : 'Your chair, <em>reserved.</em>'}
        caption={
          role === 'barber'
            ? 'Publish your hours once. ClipBook handles the bookings.'
            : 'Find a barber, pick a time that suits you, and walk straight in.'
        }
        features={
          role === 'barber'
            ? ['Set your hours and slot length', 'Block days off in seconds', 'Accept requests or auto-confirm']
            : ['Live availability, no phone calls', 'Reschedule or cancel online', 'Reminders in your inbox']
        }
      />
      <div className="auth-panel">
        <form className="auth-form stack page-enter" onSubmit={onSubmit} noValidate>
          <Link to="/" className="hide-lg" style={{ marginBottom: 12 }} aria-label="ClipBook home">
            <Brand size={36} />
          </Link>
          <div>
            <div className="eyebrow">Get started</div>
            <h1 style={{ marginTop: 8 }}>Create your account</h1>
            <p className="muted" style={{ marginTop: 8 }}>
              Already have one?{' '}
              <Link to="/login" className="link">
                Sign in
              </Link>
            </p>
          </div>

          <div className="role-pick" role="radiogroup" aria-label="Account type">
            {[
              { v: 'customer', icon: 'user', t: 'I want a haircut', d: 'Book appointments with barbers' },
              { v: 'barber', icon: 'scissors', t: 'I am a barber', d: 'Take bookings for my shop' },
            ].map((o) => (
              <button
                key={o.v}
                type="button"
                role="radio"
                aria-checked={role === o.v}
                className={`role-option ${role === o.v ? 'active' : ''}`}
                onClick={() => setRole(o.v)}
              >
                <Icon name={o.icon} />
                <strong>{o.t}</strong>
                <span>{o.d}</span>
              </button>
            ))}
          </div>

          {closed && (
            <Alert tone="warn">
              {role === 'barber' ? 'Barber' : 'Customer'} sign-ups are paused right now. Please check back later.
            </Alert>
          )}
          {error && <Alert tone="error">{error}</Alert>}

          <div className="form-grid">
            <Field label="Full name" error={errors.name}>
              <Input value={form.name} onChange={set('name')} autoComplete="name" placeholder="Ali Raza" />
            </Field>
            <Field label="Phone" hint="Optional">
              <Input value={form.phone} onChange={set('phone')} autoComplete="tel" placeholder="0300 1234567" />
            </Field>
            <Field label="Email" error={errors.email} className="span-2">
              <Input type="email" value={form.email} onChange={set('email')} autoComplete="email" placeholder="you@example.com" />
            </Field>
            <Field label="Password" error={errors.password} hint="At least 6 characters" className="span-2">
              <Input type="password" value={form.password} onChange={set('password')} autoComplete="new-password" />
            </Field>

            {role === 'barber' && (
              <>
                <Field label="Shop name" error={errors.shopName} className="span-2">
                  <Input value={form.shopName} onChange={set('shopName')} placeholder="Fade Factory" />
                </Field>
                <Field label="City">
                  <Input value={form.city} onChange={set('city')} placeholder="Lahore" />
                </Field>
                <Field label="Address">
                  <Input value={form.address} onChange={set('address')} placeholder="12 Main Boulevard" />
                </Field>
                <Field label="Short bio" hint="What you are known for" className="span-2">
                  <Textarea value={form.bio} onChange={set('bio')} rows={3} maxLength={400} />
                </Field>
              </>
            )}
          </div>

          <Button type="submit" size="lg" block loading={submitting} disabled={closed}>
            {role === 'barber' ? 'Create barber account' : 'Create account'}
          </Button>
        </form>
      </div>
    </div>
  );
}
