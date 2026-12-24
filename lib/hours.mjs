// What Google says about one calendar day, read from a Places API (New)
// currentOpeningHours object. That field covers today plus six days and
// already includes holiday hours.

const same = (d, day) => d && d.year === day.year && d.month === day.month && d.day === day.day;

const clock = (p) => {
  if (!p || p.hour === undefined) return '';
  const h = p.hour % 12 === 0 ? 12 : p.hour % 12;
  const m = String(p.minute ?? 0).padStart(2, '0');
  return `${h}:${m} ${p.hour < 12 ? 'AM' : 'PM'}`;
};

// Returns { status: 'open' | 'closed' | 'unknown', text, special }
// special is true when Google marks the day as having holiday hours.
export function googleOnDate(hours, day) {
  if (!hours) return { status: 'unknown', text: 'Google has no hours for this place', special: false };
  const special = (hours.specialDays ?? []).some((s) => same(s.date, day));
  const periods = hours.periods ?? [];
  const dated = periods.some((p) => p.open?.date);
  if (periods.length > 0 && !dated) {
    return { status: 'unknown', text: 'Google gave hours without dates', special };
  }
  // A period counts for the day if it starts on it, or started earlier and is still running.
  const spans = periods.some((p) => before(p.open?.date, day) && (!p.close || after(p.close.date, day)));
  if (spans) return { status: 'open', text: 'Open 24 hours', special };
  const onDay = periods.filter((p) => same(p.open?.date, day));
  if (onDay.length === 0) {
    const covered = periods.length === 0 || periods.some((p) => after(p.open.date, day)) || special;
    if (!covered) return { status: 'unknown', text: 'The day is outside the week Google returned', special };
    return { status: 'closed', text: 'Closed', special };
  }
  const text = onDay
    .map((p) => (p.close ? `${clock(p.open)} to ${clock(p.close)}` : 'Open 24 hours'))
    .join(', ');
  return { status: 'open', text, special };
}

const num = (d) => d.year * 10000 + d.month * 100 + d.day;
const before = (d, day) => d && num(d) < num(day);
const after = (d, day) => d && num(d) > num(day);
