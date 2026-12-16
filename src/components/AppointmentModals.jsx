import { useEffect, useState } from 'react';
import api from '../api/client';
import { fmtDate, fmtTime } from '../lib/format';
import { useToast } from '../context/ToastContext';
import SlotPicker from './SlotPicker';
import { Alert, Button, Field, Modal, Skeleton, Textarea } from './ui';

const refreshBadges = () => {
  window.dispatchEvent(new Event('notifications:refresh'));
  window.dispatchEvent(new Event('counts:refresh'));
};

export function RescheduleModal({ appointment, onClose, onDone }) {
  const toast = useToast();
  const [barber, setBarber] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [pick, setPick] = useState({ date: appointment?.date, startTime: null });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const barberId = appointment?.barber?._id || appointment?.barber;

  useEffect(() => {
    if (!appointment) return;
    setPick({ date: appointment.date, startTime: null });
    setError('');
    api
      .get(`/barbers/${barberId}`)
      .then(({ data }) => setBarber(data.barber))
      .catch((e) => setLoadError(e.message));
  }, [appointment, barberId]);

  const submit = async () => {
    setSaving(true);
    setError('');
    try {
      const { data } = await api.patch(`/appointments/${appointment._id}/reschedule`, {
        date: pick.date,
        startTime: pick.startTime,
      });
      toast.success(`Moved to ${fmtDate(pick.date)} at ${fmtTime(pick.startTime)}`);
      refreshBadges();
      onDone?.(data.appointment);
      onClose();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={Boolean(appointment)}
      onClose={onClose}
      size="lg"
      title="Reschedule"
      subtitle={
        appointment &&
        `${appointment.service?.name} · currently ${fmtDate(appointment.date)} at ${fmtTime(appointment.startTime)}`
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Keep current time
          </Button>
          <Button onClick={submit} loading={saving} disabled={!pick.startTime}>
            {pick.startTime ? `Move to ${fmtTime(pick.startTime)}` : 'Pick a new time'}
          </Button>
        </>
      }
    >
      {error && (
        <div style={{ marginBottom: 14 }}>
          <Alert tone="error">{error}</Alert>
        </div>
      )}
      {loadError ? (
        <Alert tone="error">{loadError}</Alert>
      ) : !barber ? (
        <Skeleton h={300} r={14} />
      ) : (
        <SlotPicker
          barberId={barberId}
          serviceId={appointment?.service?._id}
          workingHours={barber.workingHours}
          value={pick}
          onChange={setPick}
          excludeSlot={{ date: appointment?.date, startTime: appointment?.startTime }}
        />
      )}
    </Modal>
  );
}

/**
 * Status change with optional reason (cancel / reject). action: 'cancelled' | 'rejected'
 */
export function ReasonModal({ appointment, action = 'cancelled', onClose, onDone, policyNote }) {
  const toast = useToast();
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setReason('');
    setError('');
  }, [appointment]);

  const submit = async () => {
    setSaving(true);
    setError('');
    try {
      const { data } = await api.patch(`/appointments/${appointment._id}/status`, {
        status: action,
        cancelReason: reason,
      });
      toast.success(action === 'rejected' ? 'Request declined' : 'Appointment cancelled');
      refreshBadges();
      onDone?.(data.appointment);
      onClose();
    } catch (e) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const verb = action === 'rejected' ? 'Decline' : 'Cancel';
  return (
    <Modal
      open={Boolean(appointment)}
      onClose={onClose}
      title={`${verb} appointment?`}
      subtitle={appointment && `${appointment.service?.name} on ${fmtDate(appointment.date)} at ${fmtTime(appointment.startTime)}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Go back
          </Button>
          <Button variant="danger" onClick={submit} loading={saving}>
            {verb} appointment
          </Button>
        </>
      }
    >
      <div className="stack">
        {error && <Alert tone="error">{error}</Alert>}
        {policyNote && <Alert tone="info">{policyNote}</Alert>}
        <Field label="Reason" hint="Optional, shared with the other party">
          <Textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} rows={3} />
        </Field>
      </div>
    </Modal>
  );
}

export async function setStatus(appointment, status, toast) {
  try {
    const { data } = await api.patch(`/appointments/${appointment._id}/status`, { status });
    toast.success({ confirmed: 'Booking confirmed', completed: 'Marked as completed' }[status] || 'Updated');
    refreshBadges();
    return data.appointment;
  } catch (e) {
    toast.error(e.message);
    return null;
  }
}
