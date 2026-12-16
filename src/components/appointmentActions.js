import { dateTime } from '../lib/format';

// Row-action items for staff (barber/admin) per appointment state
export function staffActions(a, { confirm, decline, complete, reschedule, cancel }) {
  const started = dateTime(a.date, a.startTime) <= new Date();
  if (a.status === 'pending') {
    return [
      { label: 'Accept request', icon: 'check', onClick: () => confirm(a) },
      { label: 'Reschedule', icon: 'calendar', onClick: () => reschedule(a), disabled: started },
      'sep',
      { label: 'Decline', icon: 'x', danger: true, onClick: () => decline(a) },
    ];
  }
  if (a.status === 'confirmed') {
    return [
      started && { label: 'Mark completed', icon: 'checkCircle', onClick: () => complete(a) },
      !started && { label: 'Reschedule', icon: 'calendar', onClick: () => reschedule(a) },
      'sep',
      { label: started ? 'Cancel (no-show)' : 'Cancel appointment', icon: 'x', danger: true, onClick: () => cancel(a) },
    ];
  }
  return [];
}
