// StudyMatch session times are scheduled in Utah local time (including DST).
// Keep these helpers independent of MongoDB so time boundaries can be tested.
const SESSION_TIME_ZONE = 'America/Denver';
const localFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: SESSION_TIME_ZONE,
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

function localNow(now = new Date()) {
  const parts = Object.fromEntries(
    localFormatter.formatToParts(now)
      .filter(({ type }) => ['year', 'month', 'day', 'hour', 'minute'].includes(type))
      .map(({ type, value }) => [type, value]),
  );
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

function futureDate(days, now = new Date()) {
  const { date } = localNow(now);
  // Date arithmetic on UTC calendar days avoids Daylight Saving Time surprises.
  const calendarDay = new Date(`${date}T12:00:00Z`);
  calendarDay.setUTCDate(calendarDay.getUTCDate() + days);
  return calendarDay.toISOString().slice(0, 10);
}

function hasStarted(session, now = new Date()) {
  const current = localNow(now);
  return session.date < current.date ||
    (session.date === current.date && session.time <= current.time);
}

function upcomingFilter(now = new Date()) {
  const current = localNow(now);
  return { $or: [
    { date: { $gt: current.date } },
    { date: current.date, time: { $gt: current.time } },
  ] };
}

function expiredFilter(now = new Date()) {
  const current = localNow(now);
  return { $or: [
    { date: { $lt: current.date } },
    { date: current.date, time: { $lte: current.time } },
  ] };
}

module.exports = { SESSION_TIME_ZONE, localNow, futureDate, hasStarted, upcomingFilter, expiredFilter };
