const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MON = [
  '',
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function clock(hour: string, minute: string): string | null {
  if (!/^\d+$/.test(hour) || !/^\d+$/.test(minute)) return null;
  const h = Number(hour);
  const m = Number(minute);
  if (h > 23 || m > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function namedRange(token: string, names: string[]): string | null {
  const range = token.match(/^(\d+)-(\d+)$/);
  if (!range) return null;
  const start = Number(range[1]);
  const end = Number(range[2]);
  if (names[start] === undefined || names[end] === undefined) return null;
  return `${names[start]}–${names[end]}`;
}

function describe(token: string, unit: string, names?: string[]): string {
  if (token === '*') return `every ${unit}`;
  const step = token.match(/^\*\/(\d+)$/);
  if (step) return `every ${step[1]} ${unit}`;
  if (names) {
    const span = namedRange(token, names);
    if (span) return span;
    if (/^\d+$/.test(token) && names[Number(token)]) return names[Number(token)];
  }
  if (token.includes(',')) return token.split(',').join(', ');
  return token;
}

export function explainCron(expr: string): string {
  const parts = expr.trim().split(/\s+/);
  if (parts.length !== 5) {
    return 'A schedule needs 5 fields: minute, hour, day of month, month, and day of week.';
  }
  const [min, hr, dom, mon, dow] = parts;
  if (expr.trim() === '* * * * *') return 'Runs every minute.';

  const at = clock(hr, min);
  const days = describe(dow, 'day of week', DOW);
  const months = describe(mon, 'month', MON);
  const monthDays = describe(dom, 'day of the month');

  if (at && dow !== '*' && dom === '*' && mon === '*') {
    return `Runs at ${at} on ${days}.`;
  }
  if (at && dow === '*' && dom === '*' && mon === '*') {
    return `Runs every day at ${at}.`;
  }
  if (min.startsWith('*/') && hr === '*' && dom === '*' && mon === '*' && dow === '*') {
    return `Runs ${describe(min, 'minutes')} of every hour.`;
  }

  return `Runs when minute is ${describe(min, 'minute')}, hour is ${describe(hr, 'hour')}, day of month is ${monthDays}, month is ${months}, and day of week is ${days}.`;
}
