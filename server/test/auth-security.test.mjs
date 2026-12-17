
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { env } from '../src/config/env.js';
import { googleLogin, linkGoogle, login, register, resetPassword } from '../src/controllers/auth.controller.js';
import { requireAdmin } from '../src/middleware/admin.js';
import { protect } from '../src/middleware/auth.js';
import { User } from '../src/models/User.js';
import { makeToken, RESET_TTL } from '../src/services/tokens.js';
import { signToken, verifyToken } from '../src/utils/jwt.js';

const clientId = 'guardian-test.apps.googleusercontent.com';
const kid = 'guardian-test-key';
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: 'jwk' }), kid };

function credential(t, claims = {}) {
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, json: async () => ({ keys: [jwk] }) }));
  const previousClient = env.googleClientId;
  env.googleClientId = clientId;
  t.after(() => { env.googleClientId = previousClient; });
  return jwt.sign(
    { sub: 'google-guardian-1', email: 'owner@gmail.com', email_verified: true, ...claims },
    privateKey,
    { algorithm: 'RS256', keyid: kid, issuer: 'https://accounts.google.com', audience: clientId, expiresIn: '5m' },
  );
}

const makeUser = (fields = {}) => new User({ name: 'Test Owner', email: 'owner@gmail.com', ...fields });
const signedIn = (token) => ({ headers: { authorization: 'Bearer ' + token } });

async function run(handler, req) {
  const res = {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  let error;
  await handler(req, res, (err) => { error = err; });
  return { res, error };
}

test('Google sign-in returns an existing account by subject after the provider email changes', async (t) => {
  const token = credential(t, { email: 'changed@example.com' });
  const user = makeUser({ googleId: 'google-guardian-1', emailVerified: false, sessionVersion: 2 });
  t.mock.method(User, 'findOne', async (filter) => {
    assert.deepEqual(filter, { googleId: user.googleId });
    return user;
  });
  const { res, error } = await run(googleLogin, { body: { credential: token } });
  assert.ifError(error);
  assert.equal(String(res.body.user._id), user.id);
  assert.equal(res.body.user.email, user.email);
  assert.equal(res.body.user.emailVerified, false);
  assert.equal(verifyToken(res.body.token).sessionVersion, 2);
});

test('a new Google subject cannot sign in to an existing Guardian email', async (t) => {
  const token = credential(t);
  t.mock.method(User, 'findOne', async (filter) => {
    assert.deepEqual(filter, { googleId: 'google-guardian-1' });
    return null;
  });
  t.mock.method(User, 'create', async () => { throw Object.assign(new Error('existing account'), { code: 11000 }); });
  const { res, error } = await run(googleLogin, { body: { credential: token } });
  assert.equal(error.statusCode, 409);
  assert.equal(res.body, undefined);
});

test('a new third-party Google address needs Guardian verification before linking', async (t) => {
  const token = credential(t, { email: 'owner@example.com' });
  t.mock.method(User, 'findOne', () => {
    const user = makeUser({ email: 'owner@example.com' });
    user.comparePassword = async () => true;
    return { select: async () => user };
  });
  const update = t.mock.method(User, 'findOneAndUpdate');
  const { res, error } = await run(linkGoogle, { body: { credential: token, password: 'correct-password' } });
  assert.equal(error.statusCode, 403);
  assert.equal(res.body, undefined);
  assert.equal(update.mock.callCount(), 0);
});

test('an unlinked third-party Google identity does not create an account by itself', async (t) => {
  const token = credential(t, { email: 'owner@example.com' });
  t.mock.method(User, 'findOne', async () => null);
  const create = t.mock.method(User, 'create');
  const { res, error } = await run(googleLogin, { body: { credential: token } });
  assert.equal(error.statusCode, 403);
  assert.equal(res.body, undefined);
  assert.equal(create.mock.callCount(), 0);
});

test('an authoritative new Google identity can still register and sign in', async (t) => {
  const token = credential(t);
  t.mock.method(User, 'findOne', async () => null);
  t.mock.method(User, 'create', async (fields) => makeUser(fields));
  const { res, error } = await run(googleLogin, { body: { credential: token } });
  assert.ifError(error);
  assert.equal(res.body.user.googleId, 'google-guardian-1');
  assert.equal(res.body.user.emailVerified, true);
  assert.equal(verifyToken(res.body.token).sessionVersion, 0);
});

test('linking requires valid Guardian credentials and rotates the browser session', async (t) => {
  const token = credential(t);
  const user = makeUser({ password: await bcrypt.hash('current-password', 4), emailVerified: true });
  t.mock.method(User, 'findOne', (filter) => {
    assert.deepEqual(filter, { email: user.email });
    return { select: async () => user };
  });
  const update = t.mock.method(User, 'findOneAndUpdate', async (filter, update, options) => {
    assert.equal(String(filter._id), user.id);
    assert.equal(filter.googleId, null);
    assert.equal(filter.password, user.password);
    assert.deepEqual(filter.sessionVersion, { $in: [0, null] });
    assert.deepEqual(update, { $set: { googleId: 'google-guardian-1' }, $inc: { sessionVersion: 1 } });
    assert.equal(options.returnDocument, 'after');
    return makeUser({ _id: user._id, googleId: 'google-guardian-1', sessionVersion: 1 });
  });
  const missing = await run(linkGoogle, { body: { credential: token } });
  const wrong = await run(linkGoogle, { body: { credential: token, password: 'wrong-password' } });
  assert.equal(missing.error.statusCode, 400);
  assert.equal(wrong.error.statusCode, 401);
  assert.equal(update.mock.callCount(), 0);

  const linked = await run(linkGoogle, { body: { credential: token, password: 'current-password' } });
  assert.ifError(linked.error);
  assert.equal(String(linked.res.body.user._id), user.id);
  assert.equal(verifyToken(linked.res.body.token).sessionVersion, 1);
  assert.equal(linked.res.body.user.sessionVersion, undefined);
});

test('admin middleware grants access only to the explicitly approved verified user ID', async (t) => {
  const allowed = makeUser({ emailVerified: true });
  const sameEmail = makeUser({ email: allowed.email, emailVerified: true, role: 'admin' });
  const previousAdminIds = env.adminUserIds;
  env.adminUserIds = [allowed.id];
  t.after(() => { env.adminUserIds = previousAdminIds; });
  assert.ifError((await run(requireAdmin, { user: allowed })).error);
  assert.equal((await run(requireAdmin, { user: sameEmail })).error.statusCode, 403);
  allowed.judge = true;
  assert.equal((await run(requireAdmin, { user: allowed })).error.statusCode, 403);
});

test('an existing legacy password over 72 UTF-8 bytes still works at sign-in', async (t) => {
  const legacyPassword = 'é'.repeat(37);
  const user = makeUser({ password: await bcrypt.hash(legacyPassword, 4) });
  t.mock.method(User, 'findOne', () => ({ select: async () => user }));
  const { res, error } = await run(login, { body: { email: user.email, password: legacyPassword } });
  assert.ifError(error);
  assert.ok(res.body.token);
});

test('registration and reset reject multibyte passwords over 72 bytes before storage', async (t) => {
  const lookup = t.mock.method(User, 'findOne');
  const resetLookup = t.mock.method(User, 'exists');
  const password = 'é'.repeat(37);
  const registration = await run(register, { body: { name: 'Test Owner', email: 'owner@gmail.com', password } });
  const reset = await run(resetPassword, { body: { token: makeToken(RESET_TTL).token, password } });
  assert.match(registration.error.message, /72 UTF-8 bytes/);
  assert.match(reset.error.message, /72 UTF-8 bytes/);
  assert.equal(lookup.mock.callCount(), 0);
  assert.equal(resetLookup.mock.callCount(), 0);
});

async function checkOneReset(userId, token, readUser) {
  const oldSession = signedIn(signToken(userId));
  const legacySession = signedIn(jwt.sign({ sub: String(userId) }, env.jwtSecret, { algorithm: 'HS256', expiresIn: '1h' }));
  assert.ifError((await run(protect, oldSession)).error);
  assert.equal((await run(protect, legacySession)).error.statusCode, 401);

  const passwords = ['é'.repeat(36), 'second-password'];
  const attempts = await Promise.all(passwords.map((password) => run(resetPassword, { body: { token, password } })));
  const winners = attempts.map((attempt, index) => attempt.error ? -1 : index).filter((index) => index >= 0);
  assert.equal(winners.length, 1);
  assert.equal(attempts[1 - winners[0]].error.statusCode, 400);
  assert.equal((await run(protect, oldSession)).error.statusCode, 401);
  const user = await readUser();
  assert.equal(user.sessionVersion, 1);
  assert.equal(user.resetTokenHash, undefined);
  assert.equal(user.resetTokenExpires, undefined);
  assert.equal(await user.comparePassword(passwords[winners[0]]), true);
  assert.equal(await user.comparePassword(passwords[1 - winners[0]]), false);
  assert.ifError((await run(protect, signedIn(signToken(userId, { sessionVersion: user.sessionVersion })))).error);
  const replay = await run(resetPassword, { body: { token, password: passwords[0] } });
  assert.equal(replay.error.statusCode, 400);
}

test('concurrent reset attempts use one conditional write and immediately invalidate old sessions', async (t) => {
  const { token, hash, expires } = makeToken(RESET_TTL);
  const user = makeUser({ resetTokenHash: hash, resetTokenExpires: expires });
  t.mock.method(User, 'findById', async () => user);
  const matchesToken = (filter) =>
    filter.resetTokenHash === user.resetTokenHash && user.resetTokenExpires > filter.resetTokenExpires.$gt;
  t.mock.method(User, 'exists', async (filter) => matchesToken(filter) ? { _id: user._id } : null);
  const update = t.mock.method(User, 'updateOne', async (filter, operations) => {
    assert.equal(String(filter._id), user.id);
    if (!matchesToken(filter)) return { matchedCount: 0 };
    user.set(operations.$set);
    assert.deepEqual(operations.$unset, { resetTokenHash: 1, resetTokenExpires: 1 });
    user.resetTokenHash = undefined;
    user.resetTokenExpires = undefined;
    user.sessionVersion += operations.$inc.sessionVersion;
    return { matchedCount: 1 };
  });

  await checkOneReset(user._id, token, async () => user);
  assert.equal(update.mock.callCount(), 2);
});

const mongoPort = Number(process.env.GUARDIAN_TEST_MONGO_PORT);
test('disposable MongoDB enforces single-use reset and unique Google subjects', {
  skip: !(Number.isInteger(mongoPort) && mongoPort >= 1024 && mongoPort <= 65535),
}, async (t) => {
  const database = 'guardian_auth_test_' + randomUUID().replaceAll('-', '');
  await mongoose.connect('mongodb://127.0.0.1:' + mongoPort + '/' + database, {
    autoIndex: false,
    serverSelectionTimeoutMS: 5000,
  });
  t.after(async () => {
    try {
      await mongoose.connection.dropDatabase();
    } finally {
      await mongoose.disconnect();
    }
  });

  // Confirm the unique partial index can coexist with the old sparse index at migration time.
  await User.collection.createIndex({ googleId: 1 }, { sparse: true });
  await User.createIndexes();
  await User.create({ name: 'Google Owner', email: 'first@gmail.com', googleId: 'unique-subject' });
  await assert.rejects(
    User.create({ name: 'Other Owner', email: 'other@gmail.com', googleId: 'unique-subject' }),
    { code: 11000 },
  );

  const { token, hash, expires } = makeToken(RESET_TTL);
  const { insertedId } = await User.collection.insertOne({
    name: 'Older User', email: 'owner@example.com', resetTokenHash: hash, resetTokenExpires: expires,
  });
  await checkOneReset(insertedId, token, () => User.findById(insertedId).select('+password +resetTokenHash +resetTokenExpires'));
});
