import { useEffect, useState } from 'react';
import api from '../../api/client';
import useApi from '../../hooks/useApi';
import { useToast } from '../../context/ToastContext';
import { Alert, Button, EmptyState, Field, Input, Modal, PageHeader, Select, Skeleton, Switch, Badge } from '../../components/ui';
import { DAYS, fmtDate, fmtDuration, fmtTime, todayISO } from '../../lib/format';

const ORDER = [1, 2, 3, 4, 5, 6, 0];
const INTERVALS = [15, 20, 30, 45, 60].map((m) => ({ value: m, label: `Every ${fmtDuration(m)}` }));

function normalizeHours(hours = []) {
  return ORDER.map((day) => {
    const h = hours.find((x) => x.day === day);
    return h ? { ...h } : { day, isOpen: false, openTime: '09:00', closeTime: '18:00' };
  });
}

function TimeOffModal({ open, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({ date: todayISO(), endDate: '', allDay: true, startTime: '13:00', endTime: '14:00', reason: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setForm({ date: todayISO(), endDate: '', allDay: true, startTime: '13:00', endTime: '14:00', reason: '' });
      setError('');
    }
  }, [open]);

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const { data } = await api.post('/barbers/me/blocked-slots', {
        date: form.date,
        endDate: form.allDay && form.endDate ? form.endDate : undefined,
        allDay: form.allDay,
        startTime: form.startTime,
        endTime: form.endTime,
        reason: form.reason,
      });
      toast.success('Time off added');
      if (data.conflicts > 0) {
        toast.info(`${data.conflicts} existing appointment${data.conflicts === 1 ? '' : 's'} overlap this time. Review them in Appointments.`);
      }
      onSaved(data.blockedSlots);
      onClose();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Block time off"
      subtitle="Customers cannot book blocked time. Existing bookings are not cancelled."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} loading={saving}>
            Block time
          </Button>
        </>
      }
    >
      <div className="form-grid">
        {error && (
          <div className="span-2">
            <Alert tone="error">{error}</Alert>
          </div>
        )}
        <div className="span-2">
          <Switch checked={form.allDay} onChange={(v) => setForm({ ...form, allDay: v })} label="Whole day(s)" />
        </div>
        <Field label={form.allDay ? 'From' : 'Date'}>
          <Input type="date" min={todayISO()} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
        </Field>
        {form.allDay ? (
          <Field label="Until" hint="Leave empty for a single day">
            <Input type="date" min={form.date} value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
          </Field>
        ) : (
          <div className="row" style={{ alignItems: 'flex-end' }}>
            <Field label="From">
              <Input type="time" step="900" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
            </Field>
            <Field label="To">
              <Input type="time" step="900" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
            </Field>
          </div>
        )}
        <Field label="Reason" hint="Only you see this" className="span-2">
          <Input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder={form.allDay ? 'Holiday' : 'Lunch break'} maxLength={80} />
        </Field>
      </div>
    </Modal>
  );
}

export default function BarberSchedule() {
  const toast = useToast();
  const { data: profile, setData, loading, error, reload } = useApi(() => api.get('/barbers/me/profile').then((r) => r.data.profile), []);
  const [hours, setHours] = useState([]);
  const [interval, setIntervalMin] = useState(30);
  const [autoConfirm, setAutoConfirm] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setHours(normalizeHours(profile.workingHours));
    setIntervalMin(profile.slotDurationMinutes);
    setAutoConfirm(profile.autoConfirm !== false);
  }, [profile]);

  const setDay = (day, patch) => setHours((list) => list.map((h) => (h.day === day ? { ...h, ...patch } : h)));

  const dirty =
    profile &&
    (JSON.stringify(normalizeHours(profile.workingHours)) !== JSON.stringify(hours) ||
      profile.slotDurationMinutes !== Number(interval) ||
      (profile.autoConfirm !== false) !== autoConfirm);

  const save = async () => {
    const bad = hours.find((h) => h.isOpen && h.openTime >= h.closeTime);
    if (bad) {
      setFormError(`${DAYS[bad.day]}: closing time must be after opening time.`);
      return;
    }
    setFormError('');
    setSaving(true);
    try {
      const { data } = await api.put('/barbers/me/profile', {
        workingHours: hours,
        slotDurationMinutes: Number(interval),
        autoConfirm,
      });
      setData((p) => ({ ...p, ...data.profile, blockedSlots: p.blockedSlots, services: p.services, user: p.user }));
      toast.success('Schedule saved');
    } catch (e) {
      setFormError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const removeBlock = async (id) => {
    try {
      await api.delete(`/barbers/me/blocked-slots/${id}`);
      setData((p) => ({ ...p, blockedSlots: p.blockedSlots.filter((b) => b._id !== id) }));
      toast.success('Time off removed');
    } catch (e) {
      toast.error(e.message);
    }
  };

  const copyToWeekdays = () => {
    const mon = hours.find((h) => h.day === 1);
    setHours((list) => list.map((h) => (h.day >= 2 && h.day <= 5 ? { ...h, isOpen: mon.isOpen, openTime: mon.openTime, closeTime: mon.closeTime } : h)));
  };

  if (error) {
    return (
      <Alert tone="error" onRetry={reload}>
        {error}
      </Alert>
    );
  }

  const today = todayISO();
  const upcomingBlocks = (profile?.blockedSlots || []).filter((b) => b.date >= today).sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime));

  return (
    <>
      <PageHeader
        title="Hours & time off"
        subtitle="Your weekly hours create the slots customers can book. Block time for breaks, holidays and personal days."
        actions={
          <Button onClick={save} loading={saving} disabled={!dirty}>
            {dirty ? 'Save changes' : 'Saved'}
          </Button>
        }
      />
      {formError && (
        <div style={{ marginBottom: 16 }}>
          <Alert tone="error">{formError}</Alert>
        </div>
      )}
      <div className="grid-2">
        <section className="card">
          <div className="card-head">
            <h2>Weekly hours</h2>
            <span className="spacer" />
            <Button size="sm" variant="ghost" onClick={copyToWeekdays} disabled={loading}>
              Copy Monday to Tue to Fri
            </Button>
          </div>
          {loading ? (
            <div className="card-body stack">
              {ORDER.map((d) => (
                <Skeleton key={d} h={38} />
              ))}
            </div>
          ) : (
            hours.map((h) => (
              <div key={h.day} className="hours-row">
                <Switch checked={h.isOpen} onChange={(v) => setDay(h.day, { isOpen: v })} label={DAYS[h.day]} />
                {h.isOpen ? (
                  <div className="hours-times">
                    <Input type="time" step="900" value={h.openTime} aria-label={`${DAYS[h.day]} opens`} onChange={(e) => setDay(h.day, { openTime: e.target.value })} />
                    <span className="muted">to</span>
                    <Input type="time" step="900" value={h.closeTime} aria-label={`${DAYS[h.day]} closes`} onChange={(e) => setDay(h.day, { closeTime: e.target.value })} />
                  </div>
                ) : (
                  <span className="muted">Closed</span>
                )}
              </div>
            ))
          )}
        </section>

        <div className="stack" style={{ gap: 20 }}>
          <section className="card">
            <div className="card-head">
              <h2>Booking rules</h2>
            </div>
            <div className="card-body stack">
              <Field label="Slot interval" hint="How often a new start time is offered. Each service books its own duration.">
                <Select value={interval} onChange={(e) => setIntervalMin(Number(e.target.value))} options={INTERVALS} disabled={loading} />
              </Field>
              <div>
                <Switch checked={autoConfirm} onChange={setAutoConfirm} label="Confirm bookings automatically" disabled={loading} />
                <p className="field-hint" style={{ marginTop: 6 }}>
                  {autoConfirm
                    ? 'New bookings are confirmed instantly.'
                    : 'New bookings arrive as requests that you accept or decline. The slot is held meanwhile.'}
                </p>
              </div>
            </div>
          </section>

          <section className="card">
            <div className="card-head">
              <h2>Time off</h2>
              <span className="spacer" />
              <Button size="sm" icon="plus" onClick={() => setAdding(true)}>
                Block time
              </Button>
            </div>
            {loading ? (
              <div className="card-body">
                <Skeleton h={40} />
              </div>
            ) : !upcomingBlocks.length ? (
              <EmptyState icon="pause" title="No time off planned">
                Block a lunch break, a holiday or a personal day.
              </EmptyState>
            ) : (
              upcomingBlocks.map((b) => {
                const allDay = b.startTime === '00:00' && b.endTime === '24:00';
                return (
                  <div key={b._id} className="list-item">
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <strong>{fmtDate(b.date)}</strong>
                      <div className="muted small">
                        {allDay ? 'All day' : `${fmtTime(b.startTime)} to ${fmtTime(b.endTime)}`} · {b.reason}
                      </div>
                    </div>
                    {b.date === today && <Badge tone="amber">Today</Badge>}
                    <Button size="sm" variant="ghost" icon="trash" aria-label="Remove" data-tip="Remove" onClick={() => removeBlock(b._id)} />
                  </div>
                );
              })
            )}
          </section>
        </div>
      </div>
      <TimeOffModal open={adding} onClose={() => setAdding(false)} onSaved={(blockedSlots) => setData((p) => ({ ...p, blockedSlots }))} />
    </>
  );
}
