// All date logic lives here so the whole app uses ONE timezone (config.timezone).
// Dates without time are stored as 'YYYY-MM-DD' strings (attendance date, leave dates).
const config = require('../config');

const TZ = config.timezone;
const pad = (n) => String(n).padStart(2, '0');
const dateFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
const partsFmt = new Intl.DateTimeFormat('en-US', {
  timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit',
});

const dateStrOf = (d) => dateFmt.format(d);
const todayStr = () => dateStrOf(new Date());

const parts = (d) => partsFmt.formatToParts(d).reduce((a, p) => ((a[p.type] = p.value), a), {});
const minutesOfDay = (d) => { const p = parts(d); return Number(p.hour) * 60 + Number(p.minute); };
const toMinutes = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

// Convert a local wall-clock time in TZ ("2026-12-21", "09:30") to a UTC Date.
const tzOffsetMs = (date) => {
  const p = parts(date);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - date.getTime();
};
const zonedToUtc = (dateStr, hhmm) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = hhmm.split(':').map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  return new Date(guess - tzOffsetMs(new Date(guess)));
};

const isDateStr = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));
const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10); };
const isWeekend = (s) => { const g = new Date(`${s}T00:00:00Z`).getUTCDay(); return g === 0 || g === 6; };
const eachWeekday = (start, end) => {
  const out = [];
  for (let d = start; d <= end; d = addDays(d, 1)) if (!isWeekend(d)) out.push(d);
  return out;
};
const weekdaysBetween = (s, e) => (s > e ? 0 : eachWeekday(s, e).length);
const monthRange = (year, month) => ({
  start: `${year}-${pad(month)}-01`,
  end: `${year}-${pad(month)}-${pad(new Date(Date.UTC(year, month, 0)).getUTCDate())}`,
});
const currentYM = () => { const [y, m] = todayStr().split('-').map(Number); return { year: y, month: m }; };
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// Last n months (oldest first) as [{key:'2026-07', label:'Jul'}]
const lastMonths = (n) => {
  const { year, month } = currentYM();
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const idx = year * 12 + (month - 1) - i;
    const y = Math.floor(idx / 12); const m = (idx % 12) + 1;
    out.push({ key: `${y}-${pad(m)}`, label: MONTHS[m - 1], year: y, month: m });
  }
  return out;
};

module.exports = {
  TZ, MONTHS, todayStr, dateStrOf, minutesOfDay, toMinutes, zonedToUtc, isDateStr, addDays, isWeekend,
  eachWeekday, weekdaysBetween, monthRange, currentYM, lastMonths,
};
