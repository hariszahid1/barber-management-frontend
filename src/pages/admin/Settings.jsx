import { useEffect, useState } from 'react';
import api from '../../api/client';
import useApi from '../../hooks/useApi';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { Alert, Button, Field, Input, PageHeader, Skeleton, Switch } from '../../components/ui';

const NUMBERS = [
  { key: 'bookingWindowDays', label: 'Booking window', unit: 'days', hint: 'How far ahead customers can book', min: 1, max: 365 },
  { key: 'minBookingNoticeMinutes', label: 'Minimum notice', unit: 'minutes', hint: 'Shortest time between booking and appointment', min: 0, max: 10080 },
  { key: 'cancellationCutoffHours', label: 'Change cutoff', unit: 'hours', hint: 'Customers cannot cancel or reschedule inside this window', min: 0, max: 168 },
];

const SWITCHES = [
  { key: 'requireBarberApproval', label: 'New barbers need approval', hint: 'New shops stay hidden until an admin approves them.' },
  { key: 'allowBarberRegistration', label: 'Allow barber sign-ups', hint: 'Turn off to pause new barber registrations.' },
  { key: 'allowCustomerRegistration', label: 'Allow customer sign-ups', hint: 'Turn off to pause new customer registrations.' },
];

export default function AdminSettings() {
  const toast = useToast();
  const { refresh } = useSettings();
  const { data, setData, loading, error, reload } = useApi(() => api.get('/admin/settings').then((r) => r.data.settings), []);
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data) setForm({ ...data });
  }, [data]);

  const dirty = form && data && [...NUMBERS.map((n) => n.key), ...SWITCHES.map((s) => s.key), 'platformName', 'currency'].some((k) => String(form[k]) !== String(data[k]));

  const save = async (e) => {
    e.preventDefault();
    const errs = {};
    NUMBERS.forEach((n) => {
      const v = Number(form[n.key]);
      if (!Number.isFinite(v) || v < n.min || v > n.max) errs[n.key] = `Between ${n.min} and ${n.max}`;
    });
    if (!String(form.platformName).trim()) errs.platformName = 'Required';
    if (!/^[A-Za-z]{3}$/.test(form.currency)) errs.currency = '3-letter code, e.g. PKR';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const payload = { platformName: form.platformName, currency: form.currency.toUpperCase() };
      NUMBERS.forEach((n) => (payload[n.key] = Number(form[n.key])));
      SWITCHES.forEach((s) => (payload[s.key] = Boolean(form[s.key])));
      const { data: res } = await api.put('/admin/settings', payload);
      setData(res.settings);
      refresh();
      toast.success('Settings saved');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (error) {
    return (
      <Alert tone="error" onRetry={reload}>
        {error}
      </Alert>
    );
  }

  return (
    <form onSubmit={save}>
      <PageHeader
        title="Platform settings"
        subtitle="Rules that apply to every barber and customer. Changes take effect immediately."
        actions={
          <>
            {dirty && (
              <Button variant="ghost" onClick={() => setForm({ ...data })}>
                Discard
              </Button>
            )}
            <Button type="submit" loading={saving} disabled={!dirty}>
              {dirty ? 'Save settings' : 'Saved'}
            </Button>
          </>
        }
      />
      {loading || !form ? (
        <div className="grid-2-even">
          <Skeleton h={300} r={18} />
          <Skeleton h={300} r={18} />
        </div>
      ) : (
        <div className="grid-2-even">
          <section className="card">
            <div className="card-head">
              <h2>Booking policy</h2>
            </div>
            <div className="card-body stack">
              {NUMBERS.map((n) => (
                <Field key={n.key} label={`${n.label} (${n.unit})`} hint={n.hint} error={errors[n.key]}>
                  <Input type="number" min={n.min} max={n.max} value={form[n.key]} onChange={(e) => setForm({ ...form, [n.key]: e.target.value })} />
                </Field>
              ))}
            </div>
          </section>
          <div className="stack" style={{ gap: 20 }}>
            <section className="card">
              <div className="card-head">
                <h2>Registration & approval</h2>
              </div>
              <div className="card-body stack">
                {SWITCHES.map((s) => (
                  <div key={s.key}>
                    <Switch checked={Boolean(form[s.key])} onChange={(v) => setForm({ ...form, [s.key]: v })} label={s.label} />
                    <p className="field-hint" style={{ marginTop: 4, marginLeft: 50 }}>
                      {s.hint}
                    </p>
                  </div>
                ))}
              </div>
            </section>
            <section className="card">
              <div className="card-head">
                <h2>Brand & currency</h2>
              </div>
              <div className="card-body form-grid">
                <Field label="Platform name" error={errors.platformName}>
                  <Input value={form.platformName} onChange={(e) => setForm({ ...form, platformName: e.target.value })} maxLength={60} />
                </Field>
                <Field label="Currency" error={errors.currency}>
                  <Input value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })} maxLength={3} />
                </Field>
              </div>
            </section>
          </div>
        </div>
      )}
    </form>
  );
}
