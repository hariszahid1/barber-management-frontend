const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const pad = (n) => String(n).padStart(2, '0');

export const toISODate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const parseDate = (s) => new Date(`${s}T00:00:00`);

export const todayISO = () => toISODate(new Date());

export const addDaysISO = (s, n) => {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return toISODate(d);
};

export const toMinutes = (t) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};

export const dateTime = (date, time) => {
  const d = parseDate(date);
  d.setMinutes(toMinutes(time));
  return d;
};

export const fmtTime = (t) => {
  if (!t) return '';
  const m = toMinutes(t);
  if (m >= 1440) return 'midnight';
  const h = Math.floor(m / 60);
  const mm = m % 60;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${pad(mm)} ${suffix}`;
};

export const fmtDate = (s, { weekday = true, year = false } = {}) => {
  if (!s) return '';
  const d = parseDate(s);
  const base = `${d.getDate()} ${MONTHS[d.getMonth()]}${year ? ` ${d.getFullYear()}` : ''}`;
  return weekday ? `${DAYS_SHORT[d.getDay()]}, ${base}` : base;
};

export const fmtMonth = (s) => MONTHS[parseDate(s).getMonth()];

export const relativeDay = (s) => {
  const t = todayISO();
  if (s === t) return 'Today';
  if (s === addDaysISO(t, 1)) return 'Tomorrow';
  if (s === addDaysISO(t, -1)) return 'Yesterday';
  return fmtDate(s);
};

export const timeAgo = (iso) => {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const fmtDuration = (min) => {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return m ? `${h} h ${m} min` : `${h} h`;
};

export const money = (n, currency = 'PKR') =>
  n === null || n === undefined
    ? '-'
    : `${currency} ${Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;

export const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

// Muted, brand-safe tones for monogram tiles
const TONES = ['#2b241e', '#24344d', '#3d4a3a', '#5b3a2e', '#4a3f5c', '#7a5a2c'];
export const toneFor = (seed = '') => {
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return TONES[h % TONES.length];
};

export const isPast = (a) => dateTime(a.date, a.endTime) < new Date();

export const openStatus = (workingHours = []) => {
  const now = new Date();
  const today = workingHours.find((h) => h.day === now.getDay());
  const mins = now.getHours() * 60 + now.getMinutes();
  if (today?.isOpen && mins < toMinutes(today.closeTime)) {
    if (mins >= toMinutes(today.openTime)) return { open: true, label: `Open until ${fmtTime(today.closeTime)}` };
    return { open: true, label: `Opens today ${fmtTime(today.openTime)}` };
  }
  for (let i = 1; i <= 7; i += 1) {
    const day = (now.getDay() + i) % 7;
    const h = workingHours.find((x) => x.day === day && x.isOpen);
    if (h) return { open: false, label: `Opens ${i === 1 ? 'tomorrow' : DAYS_SHORT[day]} ${fmtTime(h.openTime)}` };
  }
  return { open: false, label: 'Not taking bookings' };
};

export const STATUS = {
  pending: { label: 'Awaiting confirmation', short: 'Pending', tone: 'amber' },
  confirmed: { label: 'Confirmed', short: 'Confirmed', tone: 'green' },
  completed: { label: 'Completed', short: 'Completed', tone: 'blue' },
  cancelled: { label: 'Cancelled', short: 'Cancelled', tone: 'red' },
  rejected: { label: 'Declined', short: 'Declined', tone: 'red' },
};
