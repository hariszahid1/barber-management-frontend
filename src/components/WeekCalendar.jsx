import { useEffect, useMemo, useState } from 'react';
import { addDaysISO, DAYS_SHORT, fmtTime, parseDate, todayISO, toMinutes } from '../lib/format';

const PX = 1.1; // pixels per minute

export default function WeekCalendar({ weekStart, appointments = [], workingHours = [], blockedSlots = [], onSelect }) {
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDaysISO(weekStart, i)), [weekStart]);
  const today = todayISO();
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(t);
  }, []);

  const open = workingHours.filter((h) => h.isOpen);
  const startMin = Math.floor(Math.min(...(open.length ? open.map((h) => toMinutes(h.openTime)) : [540])) / 60) * 60;
  const endMin = Math.ceil(Math.max(...(open.length ? open.map((h) => toMinutes(h.closeTime)) : [1080])) / 60) * 60;
  const height = (endMin - startMin) * PX;
  const hours = [];
  for (let m = startMin; m <= endMin; m += 60) hours.push(m);

  const top = (t) => (Math.max(startMin, Math.min(endMin, toMinutes(t))) - startMin) * PX;
  const nowMin = now.getHours() * 60 + now.getMinutes();

  return (
    <div className="table-scroll">
      <div className="week">
        <div className="week-head" />
        {days.map((d) => {
          const dt = parseDate(d);
          return (
            <div key={d} className={`week-head ${d === today ? 'today' : ''}`}>
              <div className="wd">{DAYS_SHORT[dt.getDay()]}</div>
              <div className="dn">{dt.getDate()}</div>
            </div>
          );
        })}

        <div className="week-times" style={{ height }}>
          {hours.map((m) => (
            <span key={m} className="week-time" style={{ top: (m - startMin) * PX }}>
              {m < endMin || m === startMin ? fmtTime(`${String(Math.floor(m / 60)).padStart(2, '0')}:00`).replace(':00', '') : ''}
            </span>
          ))}
        </div>

        {days.map((d) => {
          const dow = parseDate(d).getDay();
          const h = workingHours.find((x) => x.day === dow);
          const closed = !h?.isOpen;
          const dayAppts = appointments.filter((a) => a.date === d && ['pending', 'confirmed', 'completed'].includes(a.status));
          const blocks = blockedSlots.filter((b) => b.date === d);
          return (
            <div
              key={d}
              className={`week-col ${closed ? 'closed' : ''}`}
              style={{ height, backgroundSize: `100% ${60 * PX}px` }}
            >
              {blocks.map((b) => (
                <div key={b._id} className="week-block" style={{ top: top(b.startTime), height: Math.max(18, top(b.endTime) - top(b.startTime)) }}>
                  {b.reason}
                </div>
              ))}
              {dayAppts.map((a) => {
                const evHeight = Math.max(26, top(a.endTime) - top(a.startTime) - 2);
                // Two stacked lines need ~44px; shorter slots get a single compact row.
                const compact = evHeight < 44;
                return (
                <button
                  key={a._id}
                  type="button"
                  className={`week-event ${a.status} ${compact ? 'compact' : ''}`}
                  style={{ top: top(a.startTime) + 1, height: evHeight }}
                  onClick={() => onSelect?.(a)}
                  title={`${a.customer?.name} · ${fmtTime(a.startTime)} · ${a.service?.name}`}
                >
                  <strong>{a.customer?.name}</strong>
                  <span className="tnum">
                    {fmtTime(a.startTime)} · {a.service?.name}
                  </span>
                </button>
                );
              })}
              {d === today && nowMin >= startMin && nowMin <= endMin && (
                <div className="week-now" style={{ top: (nowMin - startMin) * PX }} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
