import { useState } from 'react';
import { useToast } from '../context/ToastContext';
import { ReasonModal, RescheduleModal, setStatus } from '../components/AppointmentModals';
import { staffActions } from '../components/appointmentActions';

// Shared barber/admin appointment actions with their modals
export default function useStaffActions(onUpdated) {
  const toast = useToast();
  const [moving, setMoving] = useState(null);
  const [reasonFor, setReasonFor] = useState(null);

  const handlers = {
    confirm: async (a) => {
      const u = await setStatus(a, 'confirmed', toast);
      if (u) onUpdated(u);
    },
    complete: async (a) => {
      const u = await setStatus(a, 'completed', toast);
      if (u) onUpdated(u);
    },
    reschedule: (a) => setMoving(a),
    cancel: (a) => setReasonFor({ a, action: 'cancelled' }),
    decline: (a) => setReasonFor({ a, action: 'rejected' }),
  };

  const modals = (
    <>
      <RescheduleModal appointment={moving} onClose={() => setMoving(null)} onDone={onUpdated} />
      <ReasonModal
        appointment={reasonFor?.a || null}
        action={reasonFor?.action}
        onClose={() => setReasonFor(null)}
        onDone={onUpdated}
      />
    </>
  );

  return { actionsFor: (a) => staffActions(a, handlers), handlers, modals };
}
