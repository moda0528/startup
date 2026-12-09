// MongoDB storage for StudyMatch study sessions.
const { getDatabase } = require('./database');
const crypto = require('node:crypto');
const { futureDate, upcomingFilter, expiredFilter } = require('./sessionSchedule');

function collection() {
  return getDatabase().collection('sessions');
}

async function ensureIndexes() {
  await collection().createIndex({ id: 1 }, { unique: true });
}

async function seedSamples(samples) {
  // Insert only if absent; never overwrite members or edits in MongoDB.
  for (const session of samples) {
    await collection().updateOne({ id: session.id }, { $setOnInsert: session }, { upsert: true });
  }
}

const projection = { projection: { _id: 0 } };

// Replace each expired session once with a joinable, clearly marked demo room.
// The original MongoDB record and all its chat history are retained.
function demoReplacement(session, now = new Date()) {
  const fingerprint = crypto.createHash('sha256').update(session.id).digest('hex');
  return {
    id: `demo-${fingerprint.slice(0, 32)}`,
    course: session.course,
    date: futureDate(1 + (parseInt(fingerprint.slice(0, 2), 16) % 4), now),
    time: '18:00',
    location: 'Online (Demo)',
    maxStudents: 5,
    members: [],
    createdBy: 'studymatch-demo',
    isDemo: true,
    demoSource: session.id,
  };
}

async function replaceExpiredSessions(now = new Date(), sessionsCollection = collection()) {
  const expired = await sessionsCollection.find({
    $and: [expiredFilter(now), { replacedBy: { $exists: false } }],
  }, projection).toArray();

  for (const session of expired) {
    const replacement = demoReplacement(session, now);
    // Deterministic IDs plus upsert make parallel refreshes/restarts idempotent.
    try {
      await sessionsCollection.updateOne(
        { id: replacement.id }, { $setOnInsert: replacement }, { upsert: true },
      );
    } catch (error) {
      if (error.code !== 11000) throw error; // A competing refresh inserted it first.
    }
    await sessionsCollection.updateOne(
      { id: session.id, replacedBy: { $exists: false } },
      { $set: { replacedBy: replacement.id } },
    );
  }
}

async function listSessions(now = new Date(), sessionsCollection = collection()) {
  await replaceExpiredSessions(now, sessionsCollection);
  return sessionsCollection.find(upcomingFilter(now), projection).sort({ date: 1, time: 1 }).toArray();
}

async function listMine(email, now = new Date(), sessionsCollection = collection()) {
  return sessionsCollection.find({ $and: [{ members: email }, upcomingFilter(now)] }, projection)
    .sort({ date: 1, time: 1 }).toArray();
}

function getSession(id) {
  return collection().findOne({ id }, projection);
}

async function createSession(session) {
  await collection().insertOne({ ...session });
  return session;
}

function joinSession(id, email, now = new Date()) {
  // Atomic guard prevents concurrent requests from exceeding maxStudents.
  return collection().findOneAndUpdate(
    { id, members: { $ne: email }, $expr: { $lt: [{ $size: '$members' }, '$maxStudents'] },
      ...upcomingFilter(now) },
    { $addToSet: { members: email } },
    { returnDocument: 'after', projection: { _id: 0 } },
  );
}

function leaveSession(id, email) {
  return collection().findOneAndUpdate(
    { id, members: email, createdBy: { $ne: email } },
    { $pull: { members: email } },
    { returnDocument: 'after', projection: { _id: 0 } },
  );
}

async function deleteSession(id, email) {
  const result = await collection().deleteOne({ id, createdBy: email });
  return result.deletedCount === 1;
}

module.exports = {
  ensureIndexes, seedSamples, replaceExpiredSessions, demoReplacement, listSessions, listMine,
  getSession, createSession, joinSession, leaveSession, deleteSession,
};
