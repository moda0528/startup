const { test } = require('node:test');
const assert = require('node:assert/strict');

// The session store can be tested with an in-memory collection; no MongoDB
// credentials and no modification of students' real database are required.
const databaseModule = require.resolve('../database');
require.cache[databaseModule] = { id: databaseModule, filename: databaseModule, loaded: true,
  exports: { getDatabase: () => { throw new Error('Use the injected fake collection'); } },
};
const { listSessions, listMine, replaceExpiredSessions } = require('../sessionStore');

function match(row, query) {
  return Object.entries(query).every(([key, value]) => {
    if (key === '$and') return value.every((part) => match(row, part));
    if (key === '$or') return value.some((part) => match(row, part));
    if (key === 'members') return typeof value === 'string' ? row.members.includes(value) : false;
    if (typeof value === 'object' && value !== null) {
      if ('$exists' in value) return (key in row) === value.$exists;
      if ('$lt' in value) return row[key] < value.$lt;
      if ('$lte' in value) return row[key] <= value.$lte;
      if ('$gt' in value) return row[key] > value.$gt;
    }
    return row[key] === value;
  });
}

class FakeCollection {
  constructor(initial) { this.rows = initial.map((row) => ({ ...row })); }
  find(query) {
    const matching = this.rows.filter((row) => match(row, query));
    return { sort: () => ({ toArray: async () => [...matching].sort((a, b) =>
      `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)) }),
      toArray: async () => matching };
  }
  async updateOne(query, update, { upsert } = {}) {
    const old = this.rows.find((row) => match(row, query));
    if (old) {
      if (update.$set) Object.assign(old, update.$set);
      return;
    }
    if (upsert) this.rows.push({ ...update.$setOnInsert });
  }
}

test('expired sessions disappear and get one honest, joinable demo replacement', async () => {
  const now = new Date('2026-12-09T04:20:00Z');
  const old = { id: 'old', course: 'CS 235', date: '2026-11-18', time: '18:00',
    location: 'Library', maxStudents: 5, members: ['real-user@byu.edu'], createdBy: 'real-user@byu.edu' };
  const future = { id: 'real-future', course: 'MATH 112', date: '2026-12-18', time: '15:00',
    members: ['real-user@byu.edu'] };
  const coll = new FakeCollection([old, future]);
  let visible = await listSessions(now, coll);
  assert.equal(visible.length, 2);
  assert.equal(visible.some((room) => room.id === old.id), false);
  const demo = visible.find((room) => room.isDemo);
  assert.ok(demo, 'a demo replacement is visible');
  assert.equal(demo.course, 'CS 235');
  assert.equal(demo.location, 'Online (Demo)');
  assert.equal(demo.members.length, 0, 'do not invent fake participants');
  assert.equal(demo.createdBy, 'studymatch-demo');
  assert.equal(coll.rows.find((room) => room.id === old.id).members.length, 1,
    'original record and membership are retained');
  assert.equal(coll.rows.find((room) => room.id === old.id).replacedBy, demo.id);
  await listSessions(now, coll);
  await replaceExpiredSessions(now, coll);
  assert.equal(coll.rows.length, 3, 'refreshes never spawn duplicate demo rooms');
  assert.equal((await listMine('real-user@byu.edu', now, coll)).length, 1,
    'expired rooms are hidden from My Sessions as well');

  // A subsequent expiry creates one new replacement for the expiring demo,
  // not another copy of the old user session.
  const later = new Date('2027-02-01T20:00:00Z');
  visible = await listSessions(later, coll);
  assert.equal(visible.length, 2);
  assert.equal(visible.some((room) => room.id === demo.id), false);
  assert.equal(coll.rows.length, 5, 'each newly expired room receives one successor');
  await listSessions(later, coll);
  assert.equal(coll.rows.length, 5);
});
