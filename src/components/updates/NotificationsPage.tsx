import { useEffect, useState } from 'react';
import { ArrowLeft, Bell, Sparkles } from 'lucide-react';
import { useKoma } from '../../context/KomaContext';
import {
  countUnreadNotifications,
  groupNotificationsByTime,
} from '../../data/notifications';
import { EmptyState } from '../common/EmptyState';

export function NotificationsPage() {
  const {
    notifications,
    readNotificationIds,
    openNotificationItem,
    markAllNotificationsAsRead,
    clearAllNotifications,
    restoreNotifications,
    goBack,
    navigateTo,
    showToast,
  } = useKoma();

  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 18);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const unreadCount = countUnreadNotifications(notifications, readNotificationIds);
  const sections = groupNotificationsByTime(notifications);

  const handleMarkAllRead = () => {
    if (unreadCount === 0) return;
    markAllNotificationsAsRead();
    showToast('All notifications marked read', { variant: 'success' });
  };

  const handleClearAll = () => {
    if (notifications.length === 0) return;
    clearAllNotifications();
    showToast('Notifications cleared', {
      variant: 'cleared',
      onUndo: restoreNotifications,
    });
  };

  return (
    <div
      className="koma-page-enter min-h-dvh w-full overflow-x-clip pb-16 lg:pt-[64px] lg:pb-20"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      {/* Clean Sticky Morphing Top Bar (mobile & scrolled clarity) */}
      <header
        data-scrolled={isScrolled ? 'true' : 'false'}
        className="sticky top-0 z-30 w-full transition-colors duration-200 lg:top-[64px]"
        style={{
          paddingTop: 'env(safe-area-inset-top)',
          backgroundColor: isScrolled ? 'var(--header-bg)' : 'transparent',
          backdropFilter: isScrolled ? 'blur(18px) saturate(140%)' : 'none',
          WebkitBackdropFilter: isScrolled ? 'blur(18px) saturate(140%)' : 'none',
          borderBottom: isScrolled
            ? '1px solid var(--border-subtle)'
            : '1px solid transparent',
        }}
      >
        <div className="mx-auto flex h-[54px] w-full max-w-[760px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={goBack}
              aria-label="Go back"
              className="inline-flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-full border-none transition-transform hover:opacity-85 active:scale-[0.94]"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--text-primary)',
                boxShadow: 'var(--shadow-card)',
              }}
            >
              <ArrowLeft size={17} strokeWidth={2.2} aria-hidden="true" />
            </button>

            <h1
              className="truncate text-[18px] sm:text-[20px] font-extrabold leading-none tracking-[-0.025em]"
              style={{ color: 'var(--text-primary)' }}
            >
              Notifications
            </h1>
          </div>

          {unreadCount > 0 ? (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="shrink-0 bg-transparent border-none px-1 py-1 text-[13px] font-semibold transition-opacity hover:opacity-80 active:scale-[0.97]"
              style={{ color: '#C88A55' }}
            >
              Mark all read
            </button>
          ) : notifications.length > 0 ? (
            <button
              type="button"
              onClick={handleClearAll}
              className="shrink-0 bg-transparent border-none px-1 py-1 text-[12.5px] font-semibold transition-opacity hover:opacity-80 active:scale-[0.97]"
              style={{ color: 'var(--text-muted)' }}
            >
              Clear
            </button>
          ) : null}
        </div>
      </header>

      {/* Open-Canvas Box-Free, Hairline-Free Grouped Feed */}
      <div className="mx-auto w-full max-w-[760px] px-4 pt-3 sm:px-6 sm:pt-5">
        {notifications.length === 0 ? (
          <EmptyState
            icon={<Bell size={22} strokeWidth={1.85} />}
            title="You’re all caught up"
            description="New chapter drops, creator notes, and release updates will appear here."
            actionLabel="Explore Catalog"
            onAction={() => navigateTo('explore', { instantTop: true })}
          />
        ) : (
          <div className="space-y-7 pb-6">
            {sections.map((section) => (
              <section key={section.group} aria-label={section.group}>
                <h2
                  className="mb-2.5 text-[10.5px] font-bold uppercase leading-none tracking-[0.14em]"
                  style={{ color: '#C88A55' }}
                >
                  {section.group}
                </h2>

                <div className="flex flex-col gap-1">
                  {section.items.map((item) => {
                    const isUnread = !readNotificationIds.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => openNotificationItem(item)}
                        className="group -mx-2.5 flex w-[calc(100%+20px)] items-center gap-3.5 rounded-[16px] border-none bg-transparent px-2.5 py-2.5 text-left transition-colors hover:bg-[var(--bg-subtle)]/55 active:scale-[0.99]"
                      >
                        {/* Left Thumbnail or Crisp Icon */}
                        {item.cover ? (
                          <span
                            className="relative h-[64px] w-[48px] shrink-0 overflow-hidden rounded-[10px]"
                            style={{
                              backgroundColor: 'var(--bg-subtle)',
                              boxShadow: 'var(--shadow-card)',
                            }}
                          >
                            <img
                              src={item.cover}
                              alt=""
                              loading="lazy"
                              className="h-full w-full object-cover object-[center_18%] transition-transform duration-300 group-hover:scale-105"
                            />
                          </span>
                        ) : (
                          <span
                            className="inline-flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-[12px]"
                            style={{
                              backgroundColor: 'rgba(200, 138, 85, 0.14)',
                              color: '#C88A55',
                            }}
                            aria-hidden="true"
                          >
                            {item.kind === 'system' ? (
                              <Sparkles size={19} strokeWidth={1.9} />
                            ) : (
                              <Bell size={19} strokeWidth={1.9} />
                            )}
                          </span>
                        )}

                        {/* Center Title, Concise Message & Relative Meta */}
                        <div className="min-w-0 flex-1">
                          <p
                            className="truncate text-[14.5px] font-bold leading-[1.3] tracking-[-0.015em]"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {item.title}
                          </p>
                          <p
                            className="mt-0.5 line-clamp-2 text-[13px] leading-[1.42]"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {item.message}
                          </p>
                          <p
                            className="mt-1 text-[11.5px] font-medium leading-none tabular-nums"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {item.metaText}
                          </p>
                        </div>

                        {/* Right Dot-Only Unread Indicator */}
                        {isUnread && (
                          <span
                            className="h-[8px] w-[8px] shrink-0 rounded-full"
                            style={{ backgroundColor: '#C88A55' }}
                            aria-label="Unread"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
