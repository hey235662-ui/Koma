import { useEffect, useState } from 'react';
import { Bell, Moon, Search, Sun, User } from 'lucide-react';
import { getUserInitials, type KomaUser } from '../../data/auth';
import type { AppPage, AuthMode, ThemeMode } from '../../types/manga';
import { BrandLogo } from '../common/BrandLogo';

interface HeaderProps {
  theme: ThemeMode;
  activePage: AppPage;
  currentUser: KomaUser | null;
  showUpdateBadges?: boolean;
  hasUnreadNotifications?: boolean;
  onToggleTheme: () => void;
  onOpenAuth: (mode?: AuthMode) => void;
  onOpenNotifications: () => void;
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
    >,
    options?: { focusSearch?: boolean }
  ) => void;
}

const DESKTOP_NAV_ITEMS = ['Home', 'Explore', 'Library', 'Updates'] as const;

export function Header({
  theme,
  activePage,
  currentUser,
  showUpdateBadges = true,
  hasUnreadNotifications = false,
  onToggleTheme,
  onOpenAuth,
  onOpenNotifications,
  onNavigate,
}: HeaderProps) {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 40);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  if (activePage === 'reader' || activePage === 'auth') {
    return null;
  }

  const isExplore = activePage === 'explore';
  const isLibrary = activePage === 'library';
  const isShelf = activePage === 'shelf';
  const isDetail = activePage === 'detail';
  const isUpdates = activePage === 'updates';
  const isArticle = activePage === 'article';
  const isProfile = activePage === 'profile';
  const isLegal = activePage === 'legal';
  const isNotifications = activePage === 'notifications';
  const isDownloadApp = activePage === 'download-app';
  const isNotFound = activePage === 'not-found';
  const showBellDot = showUpdateBadges && hasUnreadNotifications;
  const showFrostedBar =
    isScrolled ||
    isExplore ||
    isLibrary ||
    isShelf ||
    isDetail ||
    isUpdates ||
    isArticle ||
    isProfile ||
    isLegal ||
    isNotifications ||
    isDownloadApp ||
    isNotFound;
  const isLightBar = showFrostedBar && theme === 'light';
  const fgColor = isLightBar ? '#141413' : '#FFFFFF';
  const mutedNavColor = isLightBar
    ? 'rgba(20, 20, 19, 0.64)'
    : 'rgba(255, 255, 255, 0.72)';
  const pillBorderColor = isLightBar
    ? 'rgba(20, 20, 19, 0.24)'
    : 'rgba(255, 255, 255, 0.38)';

  return (
    <header
      className={`koma-header ${isExplore || isLibrary || isShelf || isUpdates || isDetail || isArticle || isProfile || isLegal || isNotifications || isDownloadApp || isNotFound ? 'hidden lg:block' : 'block'}`}
      data-scrolled={showFrostedBar ? 'true' : 'false'}
    >
      <div className="mx-auto flex h-[64px] w-full max-w-[1380px] items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
        {/* Left — Brand Identity */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="inline-flex items-center min-h-[44px] pr-1 bg-transparent border-none shrink-0 active:scale-[0.98] transition-transform"
          aria-label="Koma home"
        >
          <BrandLogo tone={isLightBar ? 'adaptive' : 'light-on-dark'} />
        </button>

        {/* Center — Desktop Inline Nav Links (>= 1024px) */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-8"
        >
          {DESKTOP_NAV_ITEMS.map((label) => {
            const isHome = label === 'Home';
            const isExploreItem = label === 'Explore';
            const isLibraryItem = label === 'Library';
            const isUpdatesItem = label === 'Updates';
            const isActive =
              (isHome && activePage === 'home') ||
              (isExploreItem && activePage === 'explore') ||
              (isLibraryItem && (activePage === 'library' || activePage === 'shelf')) ||
              (isUpdatesItem &&
                (activePage === 'updates' || activePage === 'article'));

            const handleNavClick = isHome
              ? () => onNavigate('home')
              : isExploreItem
                ? () => onNavigate('explore')
                : isLibraryItem
                  ? () => onNavigate('library')
                  : isUpdatesItem
                    ? () => onNavigate('updates')
                    : undefined;

            return (
              <button
                key={label}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={handleNavClick}
                className="relative py-2 text-[14px] whitespace-nowrap shrink-0 bg-transparent border-none transition-colors active:scale-[0.98]"
                style={{
                  color: isActive ? fgColor : mutedNavColor,
                  fontWeight: isActive ? 700 : 500,
                }}
              >
                {label}
                {isActive && (
                  <span
                    className="absolute left-1/2 -translate-x-1/2 bottom-0 h-[2px] w-4 rounded-full"
                    style={{ backgroundColor: 'var(--accent)' }}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right — Zero-Box Transparent Action Icons + Transparent Outlined Sign In Pill */}
        <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('explore', { focusSearch: true })}
            aria-label="Search catalog"
            className="koma-header-icon-btn"
            style={{ color: fgColor }}
          >
            <Search size={19} strokeWidth={1.75} />
          </button>

          {!isExplore && (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={
                theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
              }
              className="koma-header-icon-btn relative"
              style={{ color: fgColor }}
            >
              <span className="relative inline-flex h-[19px] w-[19px] items-center justify-center">
                <Sun
                  size={19}
                  strokeWidth={1.75}
                  aria-hidden="true"
                  className="absolute inset-0"
                  style={{
                    opacity: theme === 'dark' ? 1 : 0,
                    transform:
                      theme === 'dark'
                        ? 'rotate(0deg) scale(1)'
                        : 'rotate(-75deg) scale(0.5)',
                    transition:
                      'transform 320ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                />
                <Moon
                  size={19}
                  strokeWidth={1.75}
                  aria-hidden="true"
                  className="absolute inset-0"
                  style={{
                    opacity: theme === 'light' ? 1 : 0,
                    transform:
                      theme === 'light'
                        ? 'rotate(0deg) scale(1)'
                        : 'rotate(75deg) scale(0.5)',
                    transition:
                      'transform 320ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms cubic-bezier(0.22, 1, 0.36, 1)',
                  }}
                />
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label={showBellDot ? 'Notifications, unread' : 'Notifications'}
            aria-current={isNotifications ? 'page' : undefined}
            data-unread-dot={showBellDot ? 'true' : 'false'}
            className="koma-header-icon-btn relative"
            style={{ color: isNotifications ? 'var(--accent)' : fgColor }}
          >
            <Bell size={19} strokeWidth={isNotifications ? 2.15 : 1.75} />
            {showBellDot && (
              <span
                className="pointer-events-none absolute top-[9px] right-[8px] h-[8px] w-[8px] rounded-full"
                style={{
                  backgroundColor: '#C88A55',
                  boxShadow: isLightBar
                    ? '0 0 0 1.5px rgba(247, 244, 239, 0.9)'
                    : '0 0 0 1.5px rgba(14, 14, 13, 0.72)',
                }}
                aria-hidden="true"
              />
            )}
          </button>

          {currentUser ? (
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              aria-label="Open Profile"
              aria-current={isProfile ? 'page' : undefined}
              className="ml-1 inline-flex h-[36px] w-[36px] shrink-0 items-center justify-center overflow-hidden rounded-full p-0 text-[12px] font-extrabold tracking-[-0.01em] transition-transform hover:opacity-90 active:scale-[0.94]"
              style={{
                background:
                  'linear-gradient(145deg, rgba(200, 138, 85, 0.32), rgba(200, 138, 85, 0.14))',
                border: `1.5px solid ${
                  isProfile ? '#C88A55' : 'rgba(200, 138, 85, 0.45)'
                }`,
                color: isLightBar ? '#9A602F' : '#F2C396',
              }}
            >
              {currentUser.avatar ? (
                <img
                  src={currentUser.avatar}
                  alt=""
                  className="h-full w-full object-cover object-[center_18%]"
                />
              ) : (
                getUserInitials(currentUser.name)
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth('signin')}
              aria-label="Sign in"
              className="ml-1 inline-flex h-[34px] sm:h-[36px] items-center gap-1.5 rounded-full px-2.5 sm:px-3.5 text-[12px] sm:text-[13px] font-semibold whitespace-nowrap shrink-0 transition-opacity hover:opacity-80 active:scale-[0.97]"
              style={{
                background: 'transparent',
                border: `1px solid ${pillBorderColor}`,
                color: fgColor,
                transition:
                  'border-color 220ms cubic-bezier(0.16, 1, 0.3, 1), color 220ms cubic-bezier(0.16, 1, 0.3, 1), opacity 150ms cubic-bezier(0.16, 1, 0.3, 1), transform 150ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              <User size={15} strokeWidth={1.85} aria-hidden="true" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
