import type { LegalSupportPageId } from './editorialPages';
import type { LibraryTab } from '../types/manga';

export const NOTIFICATIONS_BELL_CLEARED_KEY = 'koma_notifications_read';
export const NOTIFICATION_READ_IDS_KEY = 'koma_notification_read_ids';
export const NOTIFICATIONS_CLEARED_ALL_KEY = 'koma_notifications_cleared';

export type NotificationGroup = 'Today' | 'This week' | 'Earlier';

export type NotificationKind = 'chapter' | 'anime' | 'creator' | 'system';

export type NotificationTarget =
  | { kind: 'reader'; mangaId: string; chapterNumber: number }
  | { kind: 'detail'; mangaId: string }
  | { kind: 'article'; articleId: string }
  | { kind: 'legal'; pageId: LegalSupportPageId }
  | { kind: 'library'; tab: LibraryTab };

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  metaText: string;
  group: NotificationGroup;
  kind: NotificationKind;
  cover?: string;
  defaultRead?: boolean;
  target: NotificationTarget;
}

export const NOTIFICATION_GROUP_ORDER: NotificationGroup[] = [
  'Today',
  'This week',
  'Earlier',
];

export function getDefaultReadNotificationIds(
  items: NotificationItem[] = []
): string[] {
  return items.filter((item) => item.defaultRead).map((item) => item.id);
}

export function parseNotificationsBellCleared(raw: string | null): boolean {
  if (raw === null) return false;
  const trimmed = raw.trim().toLowerCase();
  return trimmed === 'true' || trimmed === '1';
}

export function parseNotificationReadIds(raw: string | null): string[] | null {
  if (raw === null) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const seen = new Set<string>();
    const clean: string[] = [];
    for (const id of parsed) {
      if (typeof id === 'string' && id.length > 0 && !seen.has(id)) {
        seen.add(id);
        clean.push(id);
      }
    }
    return clean;
  } catch {
    return null;
  }
}

export function groupNotificationsByTime(
  items: NotificationItem[]
): Array<{ group: NotificationGroup; items: NotificationItem[] }> {
  return NOTIFICATION_GROUP_ORDER.map((group) => ({
    group,
    items: items.filter((item) => item.group === group),
  })).filter((section) => section.items.length > 0);
}

export function countUnreadNotifications(
  items: NotificationItem[],
  readIds: string[]
): number {
  const readSet = new Set(readIds);
  let count = 0;
  for (const item of items) {
    if (!readSet.has(item.id)) {
      count += 1;
    }
  }
  return count;
}

export function markNotificationRead(
  readIds: string[],
  notificationId: string
): string[] {
  if (readIds.includes(notificationId)) {
    return readIds;
  }
  return [...readIds, notificationId];
}

export function markAllNotificationsRead(
  items: NotificationItem[]
): string[] {
  return items.map((item) => item.id);
}
