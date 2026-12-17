const pad = (n) => String(n).padStart(2, '0');

// Date -> '2026-12-04' і '09:30' (формат полів <input type="date|time">)
const toDateInput = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toTimeInput = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

// '2026-12-04' + '09:30' -> Date, або null, якщо значення некоректне
function parseDateTime(date, time = '00:00') {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  const [year, month, day] = date.split('-').map(Number);
  const [hours, minutes] = time.split(':').map(Number);
  const result = new Date(year, month - 1, day, hours, minutes);
  return toDateInput(result) === date ? result : null;
}

function addDays(d, days) {
  const result = new Date(d);
  result.setDate(result.getDate() + days);
  return result;
}

// Понеділок 00:00 того тижня, до якого належить дата
function startOfWeek(d) {
  const midnight = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return addDays(midnight, -((midnight.getDay() + 6) % 7));
}

const formatter = (options) => {
  const intl = new Intl.DateTimeFormat('uk-UA', options);
  return (d) => intl.format(typeof d === 'string' ? parseDateTime(d) : d);
};

const formatDate = formatter({ day: 'numeric', month: 'long', year: 'numeric' });
const formatShortDate = formatter({ day: 'numeric', month: 'short' });
const formatDayMonth = formatter({ day: 'numeric', month: 'long' });
const formatWeekday = formatter({ weekday: 'short' });

module.exports = {
  toDateInput, toTimeInput, parseDateTime, addDays, startOfWeek,
  formatDate, formatShortDate, formatDayMonth, formatWeekday,
};
