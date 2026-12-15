import { useEffect, useMemo, useState } from 'react';
import api from '../api/client';
import { addDaysISO, fmtDate, fmtTime, todayISO, toMinutes } from '../lib/format';
import { useSettings } from '../context/SettingsContext';
import { Alert, Calendar, EmptyState, Icon, Skeleton } from './ui';

const GROUPS = [
  { key: 'morning', label: 'Morning', icon: 'sun', test: (m) => m < 720 },
  { key: 'afternoon', label: 'Afternoon', icon: 'sunset', test: (m) => m >= 720 && m < 1020 },
  { key: 'evening', label: 'Evening', icon: 'moon', test: (m) => m >= 1020 },
];

const REASON = { booked: 'Already booked', blocked: 'Barber unavailable', past: 'Too soon to book' };

/**
 * Date + time slot selection against live availability.
 * value: { date, startTime } ; onChange(next)
 */
export default function SlotPicker({ barberId, serviceId, workingHours = [], value, onChange, maxDate, excludeSlot }) {
  const { settings } = useSettings();
  const lastDate = maxDate || settings.lastBookableDate || addDaysISO(todayISO(), settings.bookingWindowDays);
  const [state, setState] = useState({ loading: false, error: '', slots: [], message: '' });
  const [reloadKey, setReloadKey] = useState(0);
  const date = value?.date;

  const openDays = useMemo(() => new Set(workingHours.filter((h) => h.isOpen).map((h) => h.day)), [workingHours]);

  useEffect(() => {
    if (!date || !serviceId) return undefined;
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: '' }));
    api
      .get(`/barbers/${barberId}/availability`, { params: { date, serviceId } })
      .then(({ data }) => alive && setState({ loading: false, error: '', slots: data.slots || [], message: data.message || '' }))
      .catch((e) => alive && setState({ loading: false, error: e.message, slots: [], message: '' }));
    return () => {
      alive = false;
    };
  }, [barberId, serviceId, date, reloadKey]);

  // Treat the appointment being rescheduled as free so it can stay in place visually
  const slots = state.slots.map((s) =>
    excludeSlot && excludeSlot.date === date && excludeSlot.startTime === s.startTime ? { ...s, current: true } : s
  );
  const anyFree = slots.some((s) => s.available);

  return (
    <div className="date-time">
      <Calendar
        value={date}
        minDate={todayISO()}
        maxDate={lastDate}
        isDisabled={(iso) => (openDays.size && !openDays.has(new Date(`${iso}T00:00:00`).getDay()) ? 'closed' : false)}
        onChange={(d) => onChange({ date: d, startTime: null })}
      />
      <div aria-live="polite">
        {!date ? (
          <EmptyState icon="calendar" title="Pick a day">
            Open days are shown in bold. Closed days are crossed out.
          </EmptyState>
        ) : state.loading ? (
          <div className="slots">
            {Array.from({ length: 12 }, (_, i) => (
              <Skeleton key={i} h={42} r={11} />
            ))}
          </div>
        ) : state.error ? (
          <Alert tone="error" onRetry={() => setReloadKey((k) => k + 1)}>
            {state.error}
          </Alert>
        ) : !slots.length || !anyFree ? (
          <EmptyState icon="clock" title={state.message || 'Fully booked'}>
            {state.message ? 'Try another day.' : `No free times on ${fmtDate(date)}. Try another day.`}
          </EmptyState>
        ) : (
          <>
            <div className="row" style={{ marginBottom: 14 }}>
              <strong>{fmtDate(date)}</strong>
              <span className="spacer" />
              <div className="legend">
                <span>
                  <i /> Free
                </span>
                <span>
                  <i className="sel" /> Selected
                </span>
                <span>
                  <i className="off" /> Taken
                </span>
              </div>
            </div>
            {GROUPS.map((g) => {
              const list = slots.filter((s) => g.test(toMinutes(s.startTime)));
              if (!list.length) return null;
              return (
                <div key={g.key} className="slot-group">
                  <div className="slot-group-title">
                    <Icon name={g.icon} />
                    {g.label}
                    <span className="muted">· {list.filter((s) => s.available).length} free</span>
                  </div>
                  <div className="slots">
                    {list.map((s) => {
                      const disabled = !s.available && !s.current;
                      return (
                        <button
                          key={s.startTime}
                          type="button"
                          className={`slot ${value?.startTime === s.startTime ? 'selected' : ''}`}
                          disabled={disabled}
                          data-tip={disabled ? REASON[s.reason] : s.current ? 'Current time' : `Until ${fmtTime(s.endTime)}`}
                          aria-pressed={value?.startTime === s.startTime}
                          onClick={() => onChange({ date, startTime: s.startTime, endTime: s.endTime })}
                        >
                          {fmtTime(s.startTime)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
