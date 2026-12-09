const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  localNow, futureDate, hasStarted, upcomingFilter, expiredFilter,
} = require('../sessionSchedule');

test('session times use Utah time rather than EC2 server UTC time', () => {
  const instant = new Date('2026-12-09T04:20:00Z');
  assert.deepEqual(localNow(instant), { date: '2026-12-08', time: '21:20' });
  assert.equal(hasStarted({ date: '2026-12-08', time: '21:19' }, instant), true);
  assert.equal(hasStarted({ date: '2026-12-08', time: '21:20' }, instant), true);
  assert.equal(hasStarted({ date: '2026-12-08', time: '21:21' }, instant), false);
  assert.equal(hasStarted({ date: '2026-12-09', time: '08:00' }, instant), false);
  assert.ok(upcomingFilter(instant).$or);
  assert.ok(expiredFilter(instant).$or);
});

test('Utah DST and calendar boundaries are handled when scheduling demo rooms', () => {
  assert.deepEqual(localNow(new Date('2026-03-08T08:59:00Z')), { date: '2026-03-08', time: '01:59' });
  assert.deepEqual(localNow(new Date('2026-03-08T09:01:00Z')), { date: '2026-03-08', time: '03:01' });
  assert.equal(futureDate(2, new Date('2026-12-31T20:00:00Z')), '2027-01-02');
});
