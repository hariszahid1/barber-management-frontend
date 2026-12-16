import { useState } from 'react';
import api from '../../api/client';
import useApi from '../../hooks/useApi';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { Alert, Badge, Button, EmptyState, Field, Icon, Input, Modal, PageHeader, RowActions, Select, SkeletonCards, Switch, Textarea } from '../../components/ui';
import { fmtDuration } from '../../lib/format';

const DURATIONS = [15, 20, 30, 40, 45, 60, 75, 90, 120].map((m) => ({ value: m, label: fmtDuration(m) }));
const EMPTY = { name: '', description: '', durationMinutes: 30, price: '' };

function ServiceModal({ open, service, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [lastOpen, setLastOpen] = useState(null);

  // Reset the form whenever the modal opens for a different service
  const key = open ? service?._id || 'new' : null;
  if (key !== lastOpen) {
    setLastOpen(key);
    if (open) {
      setForm(service ? { name: service.name, description: service.description, durationMinutes: service.durationMinutes, price: String(service.price) } : EMPTY);
      setErrors({});
    }
  }

  const save = async () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Name is required';
    if (form.price === '' || Number(form.price) < 0 || Number.isNaN(Number(form.price))) e.price = 'Enter a valid price';
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      const payload = { ...form, durationMinutes: Number(form.durationMinutes), price: Number(form.price) };
      const { data } = service ? await api.put(`/services/${service._id}`, payload) : await api.post('/services', payload);
      toast.success(service ? 'Service updated' : 'Service added');
      onSaved(data.service, !service);
      onClose();
    } catch (err) {
      setErrors({ form: err.message });
    } finally {
      setSaving(false);
    }
  };

  const durationOptions = DURATIONS.some((d) => d.value === Number(form.durationMinutes))
    ? DURATIONS
    : [...DURATIONS, { value: Number(form.durationMinutes), label: fmtDuration(Number(form.durationMinutes)) }];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={service ? 'Edit service' : 'New service'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} loading={saving}>
            {service ? 'Save changes' : 'Add service'}
          </Button>
        </>
      }
    >
      <div className="form-grid">
        {errors.form && (
          <div className="span-2">
            <Alert tone="error">{errors.form}</Alert>
          </div>
        )}
        <Field label="Service name" error={errors.name} className="span-2">
          <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Skin fade" maxLength={80} />
        </Field>
        <Field label="Duration" hint="How long the chair is booked">
          <Select value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} options={durationOptions} />
        </Field>
        <Field label="Price" error={errors.price}>
          <Input type="number" min="0" step="50" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="1000" />
        </Field>
        <Field label="Description" hint="Optional, shown to customers" className="span-2">
          <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={300} rows={3} />
        </Field>
      </div>
    </Modal>
  );
}

export default function BarberServices() {
  const toast = useToast();
  const { formatMoney } = useSettings();
  const { data, setData, loading, error, reload } = useApi(() => api.get('/services').then((r) => r.data.services), []);
  const [editing, setEditing] = useState(null); // null | 'new' | service

  const saved = (s, isNew) => setData((list) => (isNew ? [s, ...list] : list.map((x) => (x._id === s._id ? s : x))));

  const toggle = async (s, isActive) => {
    saved({ ...s, isActive });
    try {
      const { data: res } = await api.put(`/services/${s._id}`, { isActive });
      saved(res.service);
      toast.success(isActive ? `${s.name} is visible again` : `${s.name} hidden from customers`);
    } catch (e) {
      saved(s);
      toast.error(e.message);
    }
  };

  const list = data || [];
  const active = list.filter((s) => s.isActive);

  return (
    <>
      <PageHeader
        title="Services"
        subtitle="What you offer, how long it takes, and what it costs. Hidden services stay in your history."
        actions={
          <Button icon="plus" onClick={() => setEditing('new')}>
            New service
          </Button>
        }
      />
      {error ? (
        <Alert tone="error" onRetry={reload}>
          {error}
        </Alert>
      ) : loading ? (
        <div className="service-cards">
          <SkeletonCards count={3} height={180} />
        </div>
      ) : !list.length ? (
        <div className="card">
          <EmptyState
            icon="scissors"
            title="No services yet"
            action={
              <Button icon="plus" onClick={() => setEditing('new')}>
                Add your first service
              </Button>
            }
          >
            Customers need at least one service to book you.
          </EmptyState>
        </div>
      ) : (
        <>
          <p className="muted small" style={{ marginBottom: 14 }}>
            {active.length} live · {list.length - active.length} hidden
          </p>
          <div className="service-cards stagger">
            {list.map((s) => (
              <div key={s._id} className={`service-card ${s.isActive ? '' : 'inactive'}`}>
                <div className="row" style={{ alignItems: 'flex-start' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h3>{s.name}</h3>
                    <div className="meta-line" style={{ marginTop: 4 }}>
                      <Icon name="clock" />
                      {fmtDuration(s.durationMinutes)}
                    </div>
                  </div>
                  <RowActions
                    items={[
                      { label: 'Edit', icon: 'edit', onClick: () => setEditing(s) },
                      s.isActive
                        ? { label: 'Hide from customers', icon: 'eye', onClick: () => toggle(s, false) }
                        : { label: 'Show to customers', icon: 'eye', onClick: () => toggle(s, true) },
                    ]}
                  />
                </div>
                <p className="muted small" style={{ minHeight: 20 }}>
                  {s.description || 'No description'}
                </p>
                <div className="row" style={{ marginTop: 'auto' }}>
                  <span className="price-big tnum">{formatMoney(s.price)}</span>
                  <span className="spacer" />
                  {s.isActive ? <Badge tone="green">Live</Badge> : <Badge>Hidden</Badge>}
                  <Switch checked={s.isActive} onChange={(v) => toggle(s, v)} />
                </div>
              </div>
            ))}
            <button type="button" className="add-card" onClick={() => setEditing('new')}>
              <span>
                <Icon name="plus" />
                Add a service
              </span>
            </button>
          </div>
        </>
      )}
      <ServiceModal open={Boolean(editing)} service={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={saved} />
    </>
  );
}
