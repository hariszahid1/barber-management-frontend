import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/client';
import useApi from '../../hooks/useApi';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Alert, Badge, Button, ChipInput, Field, Icon, Input, PageHeader, Skeleton, Textarea } from '../../components/ui';
import { PasswordForm, ProfileForm } from '../Account';

export default function BarberProfile() {
  const { user } = useAuth();
  const toast = useToast();
  const { data: profile, setData, loading, error, reload } = useApi(() => api.get('/barbers/me/profile').then((r) => r.data.profile), []);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (profile) {
      setForm({
        shopName: profile.shopName,
        city: profile.city || '',
        address: profile.address || '',
        bio: profile.bio || '',
        specialties: profile.specialties || [],
      });
    }
  }, [profile]);

  const save = async (e) => {
    e.preventDefault();
    if (!form.shopName.trim()) {
      setFormError('Shop name is required');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      const { data } = await api.put('/barbers/me/profile', form);
      setData((p) => ({ ...p, ...data.profile, blockedSlots: p.blockedSlots, services: p.services, user: p.user }));
      toast.success('Shop profile saved');
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <>
      <PageHeader
        title="Profile & account"
        subtitle="How your shop appears to customers, plus your personal login details."
        actions={
          <Link to={`/barbers/${user.id}`} className="btn btn-secondary">
            <Icon name="eye" />
            <span>Preview public page</span>
          </Link>
        }
      />
      {error ? (
        <Alert tone="error" onRetry={reload}>
          {error}
        </Alert>
      ) : (
        <div className="grid-2">
          <form className="card" onSubmit={save}>
            <div className="card-head">
              <h2>Shop profile</h2>
              <span className="spacer" />
              {profile && (profile.isApproved ? <Badge tone="green">Listed</Badge> : <Badge tone="amber">Awaiting approval</Badge>)}
            </div>
            {loading || !form ? (
              <div className="card-body stack">
                <Skeleton h={44} />
                <Skeleton h={44} />
                <Skeleton h={92} />
              </div>
            ) : (
              <div className="card-body form-grid">
                {formError && (
                  <div className="span-2">
                    <Alert tone="error">{formError}</Alert>
                  </div>
                )}
                <Field label="Shop name" className="span-2">
                  <Input value={form.shopName} onChange={set('shopName')} maxLength={80} />
                </Field>
                <Field label="City">
                  <Input value={form.city} onChange={set('city')} />
                </Field>
                <Field label="Address">
                  <Input value={form.address} onChange={set('address')} />
                </Field>
                <Field label="Bio" hint={`${form.bio.length}/400`} className="span-2">
                  <Textarea value={form.bio} onChange={set('bio')} maxLength={400} rows={4} />
                </Field>
                <Field label="Specialties" hint="Press Enter after each one. Shown as tags on your card." className="span-2">
                  <ChipInput value={form.specialties} onChange={(specialties) => setForm({ ...form, specialties })} placeholder="Fade, Beard trim" />
                </Field>
              </div>
            )}
            <div className="card-foot row">
              <span className="spacer" />
              <Button type="submit" loading={saving} disabled={!form}>
                Save shop profile
              </Button>
            </div>
          </form>
          <div className="stack" style={{ gap: 20 }}>
            <ProfileForm />
            <PasswordForm />
          </div>
        </div>
      )}
    </>
  );
}
