const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isValidCalendarDate(value) {
  const match = DATE_PATTERN.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month);
}

export function daysInMonth(year, month) {
  if (!Number.isInteger(year) || year < 1 || !Number.isInteger(month) || month < 1 || month > 12) {
    throw new RangeError('year and month must identify a valid calendar month');
  }
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function getEligibleDays(habit, year, month) {
  const totalDays = daysInMonth(year, month);
  const monthPrefix = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}`;
  const startDate = habit.startDate || `${monthPrefix}-01`;
  const archivedDate = habit.archivedDate || null;
  const activeDates = [];

  for (let day = 1; day <= totalDays; day += 1) {
    const date = `${monthPrefix}-${String(day).padStart(2, '0')}`;
    if (date >= startDate && (!archivedDate || date < archivedDate)) {
      activeDates.push(date);
    }
  }

  if (habit.frequencyType === 'daily') {
    return { count: activeDates.length, days: activeDates };
  }

  if (habit.frequencyType === 'weekdays') {
    const scheduledDays = habit.scheduledDays || [];
    const days = activeDates.filter((date) => {
      const [dateYear, dateMonth, dateDay] = date.split('-').map(Number);
      const weekday = new Date(Date.UTC(dateYear, dateMonth - 1, dateDay)).getUTCDay();
      return scheduledDays.includes(weekday);
    });
    return { count: days.length, days };
  }

  if (habit.frequencyType === 'weekly_target') {
    const weeklyTarget = habit.weeklyTarget;
    if (!Number.isInteger(weeklyTarget) || weeklyTarget < 1 || weeklyTarget > 7) {
      throw new RangeError('weeklyTarget must be an integer from 1 to 7');
    }
    const activeDays = activeDates.length;
    const count =
      activeDays === 0
        ? 0
        : Math.min(activeDays, Math.ceil((weeklyTarget * activeDays) / 7));
    return { count, days: activeDates.slice(0, count) };
  }

  throw new RangeError(`Unsupported frequencyType: ${habit.frequencyType}`);
}

export function resolveLocalDate(providedDate, timeZone = 'Asia/Kolkata') {
  if (providedDate !== undefined) {
    if (!isValidCalendarDate(providedDate)) {
      throw new RangeError('date must be a valid YYYY-MM-DD calendar date');
    }
    return providedDate;
  }

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const dateParts = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${dateParts.year}-${dateParts.month}-${dateParts.day}`;
}

export function addCalendarDays(date, amount) {
  if (!isValidCalendarDate(date) || !Number.isInteger(amount)) {
    throw new RangeError('date must be valid and amount must be an integer');
  }
  const [year, month, day] = date.split('-').map(Number);
  const result = new Date(Date.UTC(year, month - 1, day + amount));
  return [
    String(result.getUTCFullYear()).padStart(4, '0'),
    String(result.getUTCMonth() + 1).padStart(2, '0'),
    String(result.getUTCDate()).padStart(2, '0'),
  ].join('-');
}

export function getWeekStartDate(date) {
  if (!isValidCalendarDate(date)) {
    throw new RangeError('date must be a valid YYYY-MM-DD calendar date');
  }
  const [year, month, day] = date.split('-').map(Number);
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
  return addCalendarDays(date, -weekday);
}
