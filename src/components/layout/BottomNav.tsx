import { Bell, BookOpen, Compass, Home, User } from 'lucide-react';
import type { AppPage } from '../../types/manga';

interface BottomNavProps {
  activePage: AppPage;
  isAutoHidden?: boolean;
  showUpdateBadges?: boolean;
  onNavigate: (
    page: Exclude<
      AppPage,
      | 'detail'
      | 'reader'
      | 'article'
      | 'shelf'
      | 'auth'
      | 'legal'
      | 'notifications'
      | 'download-app'
      | 'not-found'
    >
  ) => void;
}

const NAV_TABS = [
  { id: 'home', label: 'Home', Icon: Home, hasDot: false, wired: true },
  { id: 'explore', label: 'Explore', Icon: Compass, hasDot: false, wired: true },
  { id: 'library', label: 'Library', Icon: BookOpen, hasDot: false, wired: true },
  { id: 'updates', label: 'Updates', Icon: Bell, hasDot: true, wired: true },
  { id: 'profile', label: 'Profile', Icon: User, hasDot: false, wired: true },
] as const;

export function BottomNav({
  activePage,
  isAutoHidden = false,
  showUpdateBadges = true,
  onNavigate,
}: BottomNavProps) {
  const isRouteHidden =
    activePage === 'detail' ||
    activePage === 'reader' ||
    activePage === 'article' ||
    activePage === 'shelf' ||
    activePage === 'auth' ||
    activePage === 'legal' ||
    activePage === 'notifications' ||
    activePage === 'download-app' ||
    activePage === 'not-found';
  const isHidden = isRouteHidden || isAutoHidden;
  const activeIndex =
    activePage === 'explore'
      ? 1
      : activePage === 'library'
        ? 2
        : activePage === 'updates'
          ? 3
          : activePage === 'profile'
            ? 4
            : 0;

  return (
    <div
      data-hidden={isHidden ? 'true' : 'false'}
      data-route-hidden={isRouteHidden ? 'true' : 'false'}
      aria-hidden={isHidden}
      className="koma-bottom-dock-shell pointer-events-none fixed inset-x-0 z-50 flex justify-center px-[14px] lg:hidden"
      style={{
        bottom: 'calc(12px + env(safe-area-inset-bottom))',
      }}
    >
      <nav
        aria-label="Mobile navigation"
        className={`koma-floating-dock relative grid h-[64px] w-full max-w-[440px] grid-cols-5 items-center rounded-[26px] p-[6px] ${
          isHidden ? 'pointer-events-none' : 'pointer-events-auto'
        }`}
      >
        {/* Gliding active caramel pill capsule */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-[6px] bottom-[6px] left-[6px] w-[calc((100%-12px)/5)] rounded-[20px]"
          style={{
            backgroundColor: 'var(--dock-active-pill)',
            transform: `translateX(${activeIndex * 100}%)`,
            transition: 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />

        {NAV_TABS.map(({ id, label, Icon, hasDot, wired }) => {
          const isActive =
            (id === 'home' && activePage === 'home') ||
            (id === 'explore' && activePage === 'explore') ||
            (id === 'library' && activePage === 'library') ||
            (id === 'updates' && activePage === 'updates') ||
            (id === 'profile' && activePage === 'profile');

          const handleClick =
            id === 'home'
              ? () => onNavigate('home')
              : id === 'explore'
                ? () => onNavigate('explore')
                : id === 'library'
                  ? () => onNavigate('library')
                  : id === 'updates'
                    ? () => onNavigate('updates')
                    : id === 'profile'
                      ? () => onNavigate('profile')
                      : undefined;

          return (
            <button
              key={id}
              type="button"
              tabIndex={isHidden ? -1 : undefined}
              aria-current={isActive ? 'page' : undefined}
              data-wired={wired ? 'true' : 'false'}
              onClick={handleClick}
              className="group relative z-[1] flex h-full flex-col items-center justify-center rounded-[20px] bg-transparent border-none active:scale-[0.92] transition-transform duration-150"
            >
              <span className="relative inline-flex items-center justify-center">
                <Icon
                  size={20}
                  strokeWidth={isActive ? 2.25 : 1.75}
                  fill={isActive && id === 'home' ? 'currentColor' : 'none'}
                  className={isActive ? 'text-[#C88A55]' : ''}
                  style={{
                    color: isActive ? 'var(--accent)' : 'var(--text-muted)',
                    transition: 'color 200ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                  aria-hidden="true"
                />
                {hasDot && showUpdateBadges && (
                  <span
                    className="absolute -top-[2px] -right-[4px] h-[6px] w-[6px] rounded-full"
                    style={{ backgroundColor: 'var(--accent)' }}
                    aria-hidden="true"
                  />
                )}
              </span>
              <span
                className="mt-1 text-[10.5px] leading-none whitespace-nowrap"
                style={{
                  color: isActive ? 'var(--accent)' : 'var(--text-muted)',
                  fontWeight: isActive ? 700 : 500,
                  transition: 'color 200ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              >
                {label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
