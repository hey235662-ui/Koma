import test from 'node:test';
import assert from 'node:assert/strict';
import {
  countUnreadNotifications,
  getDefaultReadNotificationIds,
  groupNotificationsByTime,
  markAllNotificationsRead,
  markNotificationRead,
  parseNotificationReadIds,
  parseNotificationsBellCleared,
} from '../data/notifications';
import { DEMO_SEEDED_NOTIFICATIONS as SEEDED_NOTIFICATIONS } from '../demo';
import { resolveInitialNavStackFromUrl } from '../utils/routeHelpers';
import {
  normalizeToastVariant,
  resolveDefaultToastTitle,
} from '../components/common/ToastPortal';

test('notifications bell cleared persistence parses string booleans strictly', () => {
  assert.equal(parseNotificationsBellCleared(null), false);
  assert.equal(parseNotificationsBellCleared('false'), false);
  assert.equal(parseNotificationsBellCleared('true'), true);
  assert.equal(parseNotificationsBellCleared('1'), true);
});

test('notification read ids parse safely and track unread counts', () => {
  assert.equal(parseNotificationReadIds(null), null);
  assert.equal(parseNotificationReadIds('bad-json'), null);
  assert.deepEqual(parseNotificationReadIds('["notif-01","notif-01","notif-02"]'), [
    'notif-01',
    'notif-02',
  ]);

  const initialRead = getDefaultReadNotificationIds(SEEDED_NOTIFICATIONS);
  const initialUnread = countUnreadNotifications(SEEDED_NOTIFICATIONS, initialRead);
  assert.equal(initialUnread > 0, true);

  const afterOne = markNotificationRead(initialRead, 'notif-01');
  assert.equal(countUnreadNotifications(SEEDED_NOTIFICATIONS, afterOne), initialUnread - 1);

  const afterAll = markAllNotificationsRead(SEEDED_NOTIFICATIONS);
  assert.equal(countUnreadNotifications(SEEDED_NOTIFICATIONS, afterAll), 0);
});

test('notifications group cleanly into Today, This week, and Earlier', () => {
  const groups = groupNotificationsByTime(SEEDED_NOTIFICATIONS);
  assert.deepEqual(
    groups.map((g) => g.group),
    ['Today', 'This week', 'Earlier']
  );
  assert.equal(groups[0].items.length > 0, true);
});

test('routeHelpers resolves valid routes and flags unknown routes for 404 page', () => {
  assert.deepEqual(resolveInitialNavStackFromUrl('/', ''), [{ type: 'home', scrollY: 0 }]);
  assert.deepEqual(resolveInitialNavStackFromUrl('/notifications', ''), [
    { type: 'home', scrollY: 0 },
    { type: 'notifications', scrollY: 0 },
  ]);
  assert.deepEqual(resolveInitialNavStackFromUrl('/manga/hero-01', ''), [
    { type: 'home', scrollY: 0 },
    { type: 'detail', mangaId: 'hero-01', scrollY: 0 },
  ]);
  assert.deepEqual(resolveInitialNavStackFromUrl('/download-app', ''), [
    { type: 'home', scrollY: 0 },
    { type: 'download-app', scrollY: 0 },
  ]);
  assert.deepEqual(resolveInitialNavStackFromUrl('/download', ''), [
    { type: 'home', scrollY: 0 },
    { type: 'download-app', scrollY: 0 },
  ]);
  assert.deepEqual(resolveInitialNavStackFromUrl('/missing-route', ''), [
    { type: 'home', scrollY: 0 },
    { type: 'not-found', missingPath: '/missing-route', scrollY: 0 },
  ]);
});

test('toast variants normalize canonical and legacy values accurately', () => {
  assert.equal(normalizeToastVariant('information', 'Anything'), 'information');
  assert.equal(normalizeToastVariant('info', 'Anything'), 'information');
  assert.equal(normalizeToastVariant('saved', 'Saved to shelf'), 'success');
  assert.equal(normalizeToastVariant('copied', 'Link copied'), 'success');
  assert.equal(normalizeToastVariant('warning', 'Low storage'), 'warning');
  assert.equal(normalizeToastVariant('error', 'Failed'), 'error');
  assert.equal(normalizeToastVariant(undefined, 'Fullscreen unavailable'), 'warning');
  assert.equal(normalizeToastVariant(undefined, 'Could not read JSON'), 'error');
  assert.equal(resolveDefaultToastTitle('success', 'saved'), 'Saved');
  assert.equal(resolveDefaultToastTitle('error'), 'Action failed');
  assert.equal(resolveDefaultToastTitle('warning'), 'Heads up');
  assert.equal(resolveDefaultToastTitle('information'), 'Notice');
});
