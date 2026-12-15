import { useState } from 'react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Avatar, Badge, Button, Field, Input, PageHeader } from '../components/ui';

export function ProfileForm() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ name: user.name, phone: user.phone || '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const save = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setError('Name is required');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const { data } = await api.put('/auth/me', form);
      setUser(data.user);
      toast.success('Profile saved');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="card" onSubmit={save}>
      <div className="card-head">
        <Avatar name={user.name} />
        <div>
          <h3>Personal details</h3>
          <div className="muted small">{user.email}</div>
        </div>
        <span className="spacer" />
        <Badge tone="brass" plain>
          {user.role}
        </Badge>
      </div>
      <div className="card-body form-grid">
        <Field label="Full name" error={error}>
          <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" />
        </Field>
        <Field label="Phone">
          <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} autoComplete="tel" />
        </Field>
      </div>
      <div className="card-foot row">
        <span className="muted small">Email changes are handled by support.</span>
        <span className="spacer" />
        <Button type="submit" loading={saving}>
          Save changes
        </Button>
      </div>
    </form>
  );
}

export function PasswordForm() {
  const toast = useToast();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.currentPassword) errs.currentPassword = 'Enter your current password';
    if (form.newPassword.length < 6) errs.newPassword = 'Use at least 6 characters';
    if (form.newPassword !== form.confirm) errs.confirm = 'Passwords do not match';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      await api.put('/auth/password', { currentPassword: form.currentPassword, newPassword: form.newPassword });
      toast.success('Password updated');
      setForm({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      setErrors({ currentPassword: err.message });
    } finally {
      setSaving(false);
    }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  return (
    <form className="card" onSubmit={save}>
      <div className="card-head">
        <h3>Password</h3>
      </div>
      <div className="card-body form-grid">
        <Field label="Current password" error={errors.currentPassword} className="span-2">
          <Input type="password" value={form.currentPassword} onChange={set('currentPassword')} autoComplete="current-password" />
        </Field>
        <Field label="New password" error={errors.newPassword}>
          <Input type="password" value={form.newPassword} onChange={set('newPassword')} autoComplete="new-password" />
        </Field>
        <Field label="Confirm new password" error={errors.confirm}>
          <Input type="password" value={form.confirm} onChange={set('confirm')} autoComplete="new-password" />
        </Field>
      </div>
      <div className="card-foot row">
        <span className="spacer" />
        <Button type="submit" variant="secondary" loading={saving}>
          Update password
        </Button>
      </div>
    </form>
  );
}

export default function Account({ embedded }) {
  return (
    <div className={embedded ? '' : 'container'} style={embedded ? undefined : { paddingTop: 40, maxWidth: 820 }}>
      <PageHeader eyebrow="Account" title="Account settings" subtitle="Keep your details up to date so barbers can reach you." />
      <div className="stack" style={{ gap: 20 }}>
        <ProfileForm />
        <PasswordForm />
      </div>
    </div>
  );
}
