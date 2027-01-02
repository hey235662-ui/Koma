import test from 'node:test';
import assert from 'node:assert/strict';
import {
  authenticateAccount,
  formatJoinedDate,
  generateUsername,
  getFirstName,
  getPasswordStrength,
  getUserInitials,
  hashPassword,
  parseActiveUser,
  parseStoredAccounts,
  registerAccount,
  signInWithGoogleAccount,
  validateEmail,
} from '../data/auth';
import {
  DEMO_ACCOUNT_EMAIL,
  createDemoSeededAccounts as createSeededAccounts,
} from '../demo';

const NOW_ISO = '2026-12-30T18:00:00.000Z';

test('generateUsername, getFirstName, and getUserInitials format cleanly', () => {
  assert.equal(generateUsername('Og pagal'), 'ogpagal');
  assert.equal(generateUsername('Aoi Takahashi'), 'aoitakahashi');
  assert.equal(generateUsername('  Renji  Sato!! '), 'renjisato');
  assert.equal(generateUsername('Sōma-Kuro'), 'somakuro');
  assert.equal(generateUsername('   '), 'komareader');

  assert.equal(getFirstName('Renji Sato'), 'Renji');
  assert.equal(getFirstName('Sora'), 'Sora');
  assert.equal(getFirstName('   '), 'Reader');

  assert.equal(getUserInitials('Renji Sato'), 'RS');
  assert.equal(getUserInitials('Aoi'), 'AO');
  assert.equal(getUserInitials('K'), 'K');
  assert.equal(getUserInitials(''), 'K');
});

test('validateEmail and getPasswordStrength behave accurately', () => {
  assert.equal(validateEmail('demo@koma.app'), true);
  assert.equal(validateEmail('bad-email'), false);
  assert.equal(validateEmail('a@b'), false);

  assert.deepEqual(getPasswordStrength('12345'), { score: 1, label: 'Weak' });
  assert.deepEqual(getPasswordStrength('abcdef'), { score: 1, label: 'Weak' });
  assert.deepEqual(getPasswordStrength('koma1234'), { score: 2, label: 'Good' });
  assert.deepEqual(getPasswordStrength('Koma#2026!'), { score: 3, label: 'Strong' });
});

test('seeded demo account authenticates and rejects wrong password', () => {
  const seeded = createSeededAccounts();
  assert.equal(seeded.length, 1);
  assert.equal(seeded[0].email, DEMO_ACCOUNT_EMAIL);
  assert.notEqual(seeded[0].passwordHash, 'koma1234');
  assert.equal(seeded[0].passwordHash, hashPassword('koma1234', DEMO_ACCOUNT_EMAIL));

  const ok = authenticateAccount(seeded, {
    email: '  DEMO@KOMA.APP ',
    password: 'koma1234',
  });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.user.name, 'Renji Sato');
    assert.equal(ok.user.username, 'renjisato');
    assert.equal('passwordHash' in ok.user, false);
  }

  const badPass = authenticateAccount(seeded, {
    email: DEMO_ACCOUNT_EMAIL,
    password: 'wrongpassword',
  });
  assert.equal(badPass.ok, false);
  if (!badPass.ok) {
    assert.equal(badPass.field, 'password');
  }

  const missing = authenticateAccount(seeded, {
    email: 'nobody@koma.app',
    password: 'password123',
  });
  assert.equal(missing.ok, false);
  if (!missing.ok) {
    assert.equal(missing.field, 'general');
  }
});

test('registerAccount validates fields, prevents duplicates, and handles unique handles', () => {
  const seeded = createSeededAccounts();

  const shortName = registerAccount(seeded, {
    name: 'A',
    email: 'aoi@koma.app',
    password: 'password123',
  });
  assert.equal(shortName.ok, false);

  const duplicate = registerAccount(seeded, {
    name: 'Another Renji',
    email: DEMO_ACCOUNT_EMAIL,
    password: 'password123',
  });
  assert.equal(duplicate.ok, false);
  if (!duplicate.ok) {
    assert.equal(duplicate.duplicateEmail, true);
  }

  const created = registerAccount(
    seeded,
    {
      name: 'Og pagal',
      email: 'og1@koma.app',
      password: 'password123',
    },
    NOW_ISO,
    'usr_test_2'
  );
  assert.equal(created.ok, true);
  if (created.ok) {
    assert.equal(created.isNewAccount, true);
    assert.equal(created.user.username, 'ogpagal');
    assert.equal(created.nextAccounts.length, 2);

    const duplicateName = registerAccount(
      created.nextAccounts,
      {
        name: 'Og pagal',
        email: 'og2@koma.app',
        password: 'password123',
      },
      NOW_ISO,
      'usr_test_3'
    );
    assert.equal(duplicateName.ok, true);
    if (duplicateName.ok) {
      assert.equal(duplicateName.user.username, 'ogpagal2');
    }

    const parsed = parseStoredAccounts(JSON.stringify(created.nextAccounts));
    assert.ok(parsed);
    assert.equal(parsed.length, 2);

    const active = parseActiveUser(JSON.stringify(created.user));
    assert.ok(active);
    assert.equal(active.email, 'og1@koma.app');
  }
});

test('signInWithGoogleAccount creates new Google user and reuses existing', () => {
  const seeded = createSeededAccounts();
  const first = signInWithGoogleAccount(
    seeded,
    { name: 'Sora Minato', email: 'sora.minato@gmail.com' },
    NOW_ISO,
    'usr_g_sora'
  );
  assert.equal(first.ok, true);
  if (!first.ok) return;
  assert.equal(first.isNewAccount, true);
  assert.equal(first.user.provider, 'google');
  assert.equal(first.user.username, 'soraminato');

  const second = signInWithGoogleAccount(
    first.nextAccounts,
    { email: 'sora.minato@gmail.com' },
    NOW_ISO
  );
  assert.equal(second.ok, true);
  if (second.ok) {
    assert.equal(second.isNewAccount, false);
    assert.equal(second.nextAccounts.length, 2);
  }

  assert.equal(formatJoinedDate(NOW_ISO), 'Dec 2026');
  assert.equal(formatJoinedDate('not-a-date'), 'Recently');
});
