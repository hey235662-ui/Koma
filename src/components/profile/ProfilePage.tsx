import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BookOpen,
  ChevronRight,
  Download,
  FileDown,
  LogOut,
  Moon,
  PanelBottom,
  Pencil,
  Settings,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Type,
  Upload,
  User,
  UserCircle2,
} from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { EditProfileSheet } from './EditProfileSheet';
import { GoogleMark } from '../auth/GoogleAuthModal';
import { ClearHistoryModal } from '../library/ClearHistoryModal';
import { ShelfCoverVisual } from '../library/ShelfCoverVisual';
import { useKoma } from '../../context/KomaContext';
import {
  rankFavoriteShelvesByEngagement,
  rankMangaIdsByEngagement,
} from '../../data/engagement';
import {
  getJoinedYear,
  getUserInitials,
} from '../../data/auth';
import {
  type ArticleFontScale,
  type DefaultReadingMode,
  type DownloadFormat,
  computeReadingTaste,
} from '../../data/settings';
import { formatShelfCountLabel, formatShelfRelativeTime } from '../../data/shelves';

type ProfileStudioTab = 'profile' | 'settings';

interface SignOutModalProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  acquireOverlayLock: () => () => void;
}

/**
 * Centered confirmation modal matching ClearHistoryModal / DeleteShelfModal
 * (true viewport center, double-ring icon badge, ZERO drag handle).
 */
function SignOutModal({
  open,
  onCancel,
  onConfirm,
  acquireOverlayLock,
}: SignOutModalProps) {
  useEffect(() => {
    if (!open) return;
    const release = acquireOverlayLock();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      release();
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onCancel, acquireOverlayLock]);

  if (!open || typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sign-out-modal-title"
      className="fixed inset-0 z-[150] flex items-center justify-center p-5"
      style={{
        backgroundColor: 'rgba(0, 0, 0, 0.56)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
      }}
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="koma-modal-pop w-full max-w-[336px] rounded-[24px] px-[22px] pb-[22px] pt-[26px] text-center"
        style={{
          backgroundColor: 'var(--bg-surface)',
          border: '1px solid var(--border-subtle)',
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.45)',
        }}
      >
        <div className="flex justify-center">
          <span
            className="inline-flex h-[56px] w-[56px] items-center justify-center rounded-full"
            style={{ backgroundColor: 'rgba(200, 138, 85, 0.08)' }}
            aria-hidden="true"
          >
            <span
              className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full"
              style={{
                backgroundColor: 'rgba(200, 138, 85, 0.16)',
                color: '#C88A55',
              }}
            >
              <LogOut size={20} strokeWidth={1.9} />
            </span>
          </span>
        </div>

        <h2
          id="sign-out-modal-title"
          className="mt-4 text-[18.5px] font-extrabold leading-[1.25] tracking-[-0.02em]"
          style={{ color: 'var(--text-primary)' }}
        >
          Sign out of Koma?
        </h2>

        <p
          className="mt-2 text-[13px] leading-[1.55]"
          style={{ color: 'var(--text-secondary)' }}
        >
          Your saved manga, shelves, and history stay synced to your Koma account.
        </p>

        <div className="mt-[22px] grid grid-cols-2 gap-[10px]">
          <button
            type="button"
            onClick={onCancel}
            className="h-[44px] rounded-full text-[13.5px] font-semibold transition-colors hover:bg-[var(--bg-subtle)] active:scale-[0.98]"
            style={{
              backgroundColor: 'transparent',
              border: '1px solid var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-[44px] rounded-full border-none text-[13.5px] font-bold transition-colors hover:bg-[#B87A45] active:scale-[0.98]"
            style={{ backgroundColor: '#C88A55', color: '#141413' }}
          >
            Sign Out
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

function ToggleSwitch({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className="relative inline-flex h-[26px] w-[44px] shrink-0 items-center rounded-full border-none p-[3px] transition-colors duration-200 active:scale-[0.95]"
      style={{
        backgroundColor: checked ? '#C88A55' : 'var(--bg-subtle)',
        border: checked ? '1px solid #C88A55' : '1px solid var(--border-strong)',
      }}
    >
      <span
        aria-hidden="true"
        className="block h-[18px] w-[18px] rounded-full transition-transform duration-200 ease-out"
        style={{
          backgroundColor: checked ? '#141413' : 'var(--text-secondary)',
          transform: checked ? 'translateX(18px)' : 'translateX(0)',
        }}
      />
    </button>
  );
}

function CompactSegmentedPill<T extends string>({
  options,
  value,
  ariaLabel,
  onChange,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  ariaLabel: string;
  onChange: (next: T) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="inline-flex shrink-0 items-center rounded-full p-[3px]"
      style={{
        backgroundColor: 'var(--bg-subtle)',
        border: '1px solid var(--border-subtle)',
      }}
    >
      {options.map((option) => {
        const active = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className="h-[28px] rounded-full border-none px-3 text-[12px] transition-all duration-150"
            style={{
              backgroundColor: active ? '#C88A55' : 'transparent',
              color: active ? '#141413' : 'var(--text-secondary)',
              fontWeight: active ? 700 : 600,
            }}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

function SectionEyebrow({
  children,
  hint,
}: {
  children: string;
  hint?: string;
}) {
  return (
    <div className="flex items-baseline gap-2">
      <p
        className="text-[10.5px] font-bold uppercase tracking-[0.14em]"
        style={{ color: '#C88A55' }}
      >
        {children}
      </p>
      {hint && (
        <span
          className="text-[11px] font-medium"
          style={{ color: 'var(--text-muted)' }}
        >
          {hint}
        </span>
      )}
    </div>
  );
}

function ProfileColophonFooter() {
  return (
    <footer
      aria-label="Koma colophon"
      className="mt-4 flex flex-col items-center pt-2 text-center select-none"
    >
      <div className="inline-flex items-center gap-2">
        <span
          className="inline-flex h-[18px] w-[18px] items-center justify-center rounded-[5px]"
          style={{ border: '1.25px solid var(--text-primary)' }}
          aria-hidden="true"
        >
          <svg
            width="9"
            height="9"
            viewBox="0 0 14 14"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M4.2 2.8V11.2M10.1 2.8L4.9 7.1L10.3 11.2"
              stroke="var(--text-primary)"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <span
          className="inline-flex items-baseline text-[14px] font-extrabold tracking-[-0.03em] leading-none"
          style={{ color: 'var(--text-primary)' }}
        >
          Koma
          <span
            className="ml-[1.5px] inline-block h-[3.5px] w-[3.5px] rounded-[1px]"
            style={{ backgroundColor: '#C88A55' }}
            aria-hidden="true"
          />
        </span>
        <span
          aria-hidden="true"
          className="text-[13px] font-bold leading-none"
          style={{
            fontFamily: "'Noto Sans JP', sans-serif",
            color: 'var(--text-secondary)',
            opacity: 0.45,
          }}
        >
          コマ
        </span>
      </div>
      <p
        className="mt-1.5 text-[11px] leading-[1.4]"
        style={{ color: 'var(--text-muted)' }}
      >
        Koma Reader · v2.4 · Cloud-synced archive
      </p>
    </footer>
  );
}

/**
 * Phase 7B Flagship 2-Tab Profile & Settings Studio.
 * - Logged Out: Clean Phase 7A Guest Profile Gate.
 * - Logged In: Seamless top banner (ZERO back arrow, ZERO avatar pencil badge),
 *   sticky desktop left identity column, open-canvas hairline-free Profile & Settings tabs.
 */
export function ProfilePage() {
  const {
    currentUser,
    theme,
    toggleTheme,
    settings,
    updateSettings,
    savedIds,
    shelves,
    readingHistory,
    clearReadingHistory,
    favoriteMangaIds,
    engagement,
    catalogMap,
    openAuth,
    signOut,
    updateProfile,
    exportLibraryBackup,
    importLibraryBackup,
    navigateTo,
    openLibraryWithTab,
    openMangaDetail,
    openReader,
    openShelfDetail,
    showToast,
    acquireOverlayLock,
    presets,
  } = useKoma();

  const [activeTab, setActiveTab] = useState<ProfileStudioTab>('profile');
  const [isGuestSettingsOpen, setIsGuestSettingsOpen] = useState(false);
  const [isSignOutOpen, setIsSignOutOpen] = useState(false);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isClearHistoryOpen, setIsClearHistoryOpen] = useState(false);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (currentUser) {
      setIsGuestSettingsOpen(false);
    }
  }, [currentUser]);

  // Live Currently Reading from most recent History entry (synced immediately from Reader)
  const latestRead = useMemo(() => {
    if (readingHistory.length === 0) return null;
    const entry = readingHistory[0];
    const series = catalogMap.get(entry.mangaId);
    if (!series) return null;
    const totalChapters = Math.max(entry.chapterNumber, series.chapterNumber || 1);
    const pct = Math.min(100, Math.max(6, Math.round((entry.chapterNumber / totalChapters) * 100)));
    return {
      entry,
      series,
      totalChapters,
      pct,
      relTime: formatShelfRelativeTime(entry.readAt),
    };
  }, [readingHistory, catalogMap]);

  // Top 3 Favorited Manga dynamically ranked by engagement (visits & active reading time)
  const topFavorites = useMemo(() => {
    const rankedIds = rankMangaIdsByEngagement(favoriteMangaIds, engagement).slice(0, 3);
    return rankedIds
      .map((id) => catalogMap.get(id) ?? null)
      .filter((series): series is NonNullable<typeof series> => Boolean(series));
  }, [favoriteMangaIds, engagement, catalogMap]);

  // Dynamic Reading Taste computed live from Favorites + Saved + Shelves + History
  const readingTaste = useMemo(() => {
    const ids: string[] = [
      ...favoriteMangaIds,
      ...favoriteMangaIds,
      ...savedIds,
      ...readingHistory.map((h) => h.mangaId),
      ...shelves.flatMap((s) => s.mangaIds),
    ];
    return computeReadingTaste(catalogMap, ids);
  }, [catalogMap, favoriteMangaIds, savedIds, readingHistory, shelves]);

  // Top 2 Favorited Shelves dynamically ranked by shelf engagement (visits & dwell time)
  const featuredShelves = useMemo(
    () => rankFavoriteShelvesByEngagement(shelves, engagement).slice(0, 2),
    [shelves, engagement]
  );

  const tasteColors =
    theme === 'light'
      ? ['#C88A55', '#D7A77D', '#E3D4C3']
      : ['#C88A55', '#9E693D', '#594433'];

  const handleConfirmSignOut = async () => {
    setIsSignOutOpen(false);
    await signOut();
    showToast('Signed out', { variant: 'info' });
  };

  const handleConfirmClearHistory = () => {
    setIsClearHistoryOpen(false);
    clearReadingHistory();
    showToast('Reading history cleared', { variant: 'cleared' });
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const result = await importLibraryBackup(text);
      if (result.ok) {
        showToast('Backup restored successfully', { variant: 'success' });
      } else {
        showToast(result.error, { variant: 'error' });
      }
    } catch {
      showToast('Could not read that backup file', { variant: 'error' });
    }
  };

  // Shared hairline-free Settings content used by both Logged-In Settings Tab and Guest Settings
  const renderSettingsContent = (isGuest: boolean) => (
    <div
      key={isGuest ? 'guest-settings-content' : 'tab-settings'}
      className={
        isGuest
          ? 'koma-tab-settle flex flex-col gap-[24px]'
          : 'koma-tab-settle flex flex-col gap-[24px] px-[18px] lg:px-0'
      }
    >
      {/* Hidden Import Backup File Input */}
      <input
        ref={importInputRef}
        type="file"
        accept="application/json,.json"
        onChange={handleImportFile}
        className="hidden"
        aria-hidden="true"
      />

      {/* GROUP 1: APPEARANCE */}
      <section aria-label="Appearance">
        <SectionEyebrow>Appearance</SectionEyebrow>
        <div className="mt-3 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              {theme === 'dark' ? (
                <Moon size={18} strokeWidth={1.8} style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
              ) : (
                <Sun size={18} strokeWidth={1.8} style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
              )}
              <span
                className="truncate text-[14.5px] font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                Theme
              </span>
            </div>
            <CompactSegmentedPill<'light' | 'dark'>
              ariaLabel="App theme"
              value={settings.theme}
              onChange={(next) => {
                if (next !== theme) toggleTheme();
                updateSettings({ theme: next });
              }}
              options={[
                { value: 'light', label: 'Light' },
                { value: 'dark', label: 'Dark' },
              ]}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <PanelBottom size={18} strokeWidth={1.8} style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
              <div className="min-w-0">
                <p
                  className="truncate text-[14.5px] font-semibold leading-[1.25]"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Auto-Hide Bottom Dock
                </p>
                <p
                  className="text-[12px]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Tuck dock away while scrolling down
                </p>
              </div>
            </div>
            <ToggleSwitch
              label="Auto-Hide Bottom Dock"
              checked={settings.autoHideDock}
              onChange={() =>
                updateSettings({ autoHideDock: !settings.autoHideDock })
              }
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <Sparkles size={18} strokeWidth={1.8} style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
              <div className="min-w-0">
                <p
                  className="truncate text-[14.5px] font-semibold leading-[1.25]"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Reduced Motion
                </p>
                <p
                  className="text-[12px]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Pause drifting walls and subtle motion
                </p>
              </div>
            </div>
            <ToggleSwitch
              label="Reduced Motion"
              checked={settings.reducedMotion}
              onChange={() =>
                updateSettings({ reducedMotion: !settings.reducedMotion })
              }
            />
          </div>
        </div>
      </section>

      {/* GROUP 2: READER & NEWS */}
      <section aria-label="Reader and News">
        <SectionEyebrow>Reader &amp; News</SectionEyebrow>
        <div className="mt-3 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <BookOpen size={18} strokeWidth={1.8} style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
              <span
                className="truncate text-[14.5px] font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                Default Reading Mode
              </span>
            </div>
            <CompactSegmentedPill<DefaultReadingMode>
              ariaLabel="Default reading mode"
              value={settings.defaultReadingMode}
              onChange={(next) => updateSettings({ defaultReadingMode: next })}
              options={[
                { value: 'vertical', label: 'Vertical' },
                { value: 'paged', label: 'Paged' },
              ]}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <Type size={18} strokeWidth={1.8} style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
              <span
                className="truncate text-[14.5px] font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                Article Font Size
              </span>
            </div>
            <CompactSegmentedPill<ArticleFontScale>
              ariaLabel="Article font size"
              value={settings.articleFontSize}
              onChange={(next) => updateSettings({ articleFontSize: next })}
              options={[
                { value: 'sm', label: 'S' },
                { value: 'md', label: 'M' },
                { value: 'lg', label: 'L' },
              ]}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <Bell size={18} strokeWidth={1.8} style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
              <div className="min-w-0">
                <p
                  className="truncate text-[14.5px] font-semibold leading-[1.25]"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Chapter &amp; News Badges
                </p>
                <p
                  className="text-[12px]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Show indicator dot on Updates tab
                </p>
              </div>
            </div>
            <ToggleSwitch
              label="Chapter and News Badges"
              checked={settings.showUpdateBadges}
              onChange={() =>
                updateSettings({ showUpdateBadges: !settings.showUpdateBadges })
              }
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <FileDown size={18} strokeWidth={1.8} style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
              <div className="min-w-0">
                <p
                  className="truncate text-[14.5px] font-semibold leading-[1.25]"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Download Format
                </p>
                <p
                  className="text-[12px]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  PDF (universal) · CBZ (comic readers) · ZIP (image folder)
                </p>
              </div>
            </div>
            <CompactSegmentedPill<DownloadFormat>
              ariaLabel="Download format"
              value={settings.downloadFormat}
              onChange={(next) => updateSettings({ downloadFormat: next })}
              options={[
                { value: 'pdf', label: 'PDF' },
                { value: 'cbz', label: 'CBZ' },
                { value: 'zip', label: 'ZIP' },
              ]}
            />
          </div>
        </div>
      </section>

      {/* GROUP 3: DATA & BACKUP */}
      <section aria-label="Data and Backup">
        <SectionEyebrow>Data &amp; Backup</SectionEyebrow>
        <div className="mt-3 flex flex-col gap-3.5">
          <button
            type="button"
            onClick={() => {
              exportLibraryBackup();
              showToast('Library backup exported', { variant: 'success' });
            }}
            className="group flex w-full items-center justify-between border-none bg-transparent py-1 text-left transition-opacity active:opacity-75"
          >
            <span className="flex items-center gap-3">
              <Download size={18} strokeWidth={1.8} style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
              <span
                className="text-[14.5px] font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                Export Library Backup
              </span>
            </span>
            <span
              className="inline-flex items-center gap-1 text-[12.5px] font-semibold"
              style={{ color: '#C88A55' }}
            >
              <span>JSON</span>
              <ChevronRight size={15} strokeWidth={2.1} aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="group flex w-full items-center justify-between border-none bg-transparent py-1 text-left transition-opacity active:opacity-75"
          >
            <span className="flex items-center gap-3">
              <Upload size={18} strokeWidth={1.8} style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
              <span
                className="text-[14.5px] font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                Import Backup
              </span>
            </span>
            <span
              className="inline-flex items-center gap-1 text-[12.5px] font-semibold"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span>Restore</span>
              <ChevronRight size={15} strokeWidth={2.1} aria-hidden="true" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIsClearHistoryOpen(true)}
            className="group flex w-full items-center justify-between border-none bg-transparent py-1 text-left transition-opacity active:opacity-75"
          >
            <span className="flex items-center gap-3">
              <Trash2 size={18} strokeWidth={1.8} style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
              <span
                className="text-[14.5px] font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                Clear Reading History
              </span>
            </span>
            <span
              className="inline-flex items-center gap-1 text-[12.5px] font-semibold"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span>Clear</span>
              <ChevronRight size={15} strokeWidth={2.1} aria-hidden="true" />
            </span>
          </button>
        </div>
      </section>

      {/* GROUP 4: ACCOUNT (Guest-aware, hairline-free) */}
      <section aria-label="Account">
        <SectionEyebrow>Account</SectionEyebrow>
        {isGuest || !currentUser ? (
          <div className="mt-3 flex items-center justify-between gap-3 py-1">
            <div className="flex min-w-0 items-center gap-3">
              <User size={18} strokeWidth={1.8} style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
              <div className="min-w-0">
                <p
                  className="truncate text-[14.5px] font-semibold leading-[1.25]"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Not signed in
                </p>
                <p
                  className="text-[12px]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Settings sync once you sign in
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openAuth('signin')}
              className="koma-auth-primary-btn inline-flex h-[36px] shrink-0 items-center justify-center rounded-full border-none px-4 text-[12.5px] font-bold"
            >
              Sign In
            </button>
          </div>
        ) : (
          <div className="mt-3 flex flex-col gap-3.5">
            <button
              type="button"
              onClick={() => setIsEditProfileOpen(true)}
              className="group flex w-full items-center justify-between border-none bg-transparent py-1 text-left transition-opacity active:opacity-75"
            >
              <span className="flex items-center gap-3">
                <UserCircle2 size={18} strokeWidth={1.8} style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
                <span
                  className="text-[14.5px] font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Edit Profile &amp; Banner
                </span>
              </span>
              <ChevronRight
                size={16}
                strokeWidth={2}
                className="transition-transform group-hover:translate-x-[3px] group-hover:text-[#C88A55]"
                style={{ color: 'var(--text-muted)' }}
                aria-hidden="true"
              />
            </button>

            <div className="flex items-center justify-between gap-3 py-1">
              <span className="flex items-center gap-3">
                <User size={18} strokeWidth={1.8} style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
                <span
                  className="text-[14.5px] font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Account
                </span>
              </span>
              <span
                className="inline-flex max-w-[210px] items-center gap-1.5 truncate text-[12.5px] font-medium"
                style={{ color: 'var(--text-secondary)' }}
              >
                {currentUser.provider === 'google' ? (
                  <>
                    <GoogleMark size={13} />
                    <span>Google Connected</span>
                  </>
                ) : (
                  <span className="truncate">{currentUser.email}</span>
                )}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsSignOutOpen(true)}
              className="mt-2 h-[46px] w-full rounded-full text-[14px] font-semibold transition-colors hover:bg-[rgba(217,107,94,0.08)] hover:border-[rgba(217,107,94,0.45)] active:scale-[0.985]"
              style={{
                backgroundColor: 'transparent',
                border: '1px solid var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              Sign Out
            </button>
          </div>
        )}
      </section>

      <ProfileColophonFooter />
    </div>
  );

  // Logged-Out Guest State: Two-Option Gate (Sign In + Settings) OR Dedicated Guest Settings View
  if (!currentUser) {
    if (isGuestSettingsOpen) {
      return (
        <div
          className="koma-page-enter koma-explore-safe-pb relative min-h-dvh w-full overflow-x-clip lg:pt-[64px]"
          style={{ backgroundColor: 'var(--bg-canvas)' }}
        >
          {/* Sticky minimal top header with circular frosted Back button + bold Settings title */}
          <header
            className="sticky top-0 z-30 w-full lg:top-[64px]"
            style={{
              paddingTop: 'env(safe-area-inset-top)',
              backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 88%, transparent)',
              backdropFilter: 'blur(18px) saturate(140%)',
              WebkitBackdropFilter: 'blur(18px) saturate(140%)',
            }}
          >
            <div className="mx-auto flex h-[56px] w-full max-w-[660px] items-center gap-3 px-[18px] lg:px-0">
              <button
                type="button"
                onClick={() => {
                  setIsGuestSettingsOpen(false);
                  window.scrollTo({ top: 0, behavior: 'instant' });
                }}
                aria-label="Back to profile"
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
                className="truncate text-[19px] font-extrabold leading-none tracking-[-0.025em]"
                style={{ color: 'var(--text-primary)' }}
              >
                Settings
              </h1>
            </div>
          </header>

          <div className="mx-auto w-full max-w-[660px] px-[18px] pb-6 pt-3 lg:px-0 lg:pt-5">
            {renderSettingsContent(true)}
          </div>

          <ClearHistoryModal
            open={isClearHistoryOpen}
            onCancel={() => setIsClearHistoryOpen(false)}
            onConfirm={handleConfirmClearHistory}
          />
        </div>
      );
    }

    return (
      <div
        className="koma-page-enter koma-explore-safe-pb relative min-h-dvh w-full overflow-x-clip"
        style={{ backgroundColor: 'var(--bg-canvas)' }}
      >
        <div
          className="flex items-center justify-between px-4 pt-3.5 lg:hidden"
          style={{ paddingTop: 'calc(14px + env(safe-area-inset-top))' }}
        >
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="inline-flex min-h-[40px] items-center border-none bg-transparent pr-1"
            aria-label="Koma home"
          >
            <BrandLogo tone="adaptive" />
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
            }
            className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-full border-none bg-transparent transition-colors hover:bg-[var(--bg-subtle)] active:scale-[0.94]"
            style={{ color: 'var(--text-primary)' }}
          >
            {theme === 'dark' ? (
              <Sun size={19} strokeWidth={1.8} />
            ) : (
              <Moon size={19} strokeWidth={1.8} />
            )}
          </button>
        </div>

        <div className="relative mx-auto flex min-h-[calc(100dvh-160px)] w-full max-w-[440px] flex-col items-center justify-center px-6 py-12 text-center lg:min-h-[calc(100dvh-64px)] lg:pt-[96px]">
          <span
            aria-hidden="true"
            className="koma-watermark pointer-events-none select-none text-[112px] leading-none lg:text-[140px]"
            style={{ marginBottom: '-42px', opacity: 0.72 }}
          >
            コマ
          </span>

          <div
            className="relative z-[1] flex h-[84px] w-[84px] items-center justify-center rounded-full"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1.5px solid var(--border-strong)',
              color: 'var(--text-muted)',
            }}
            aria-hidden="true"
          >
            <User size={34} strokeWidth={1.55} />
          </div>

          <h1
            className="relative z-[1] mt-6 text-[28px] font-extrabold leading-[1.15] tracking-[-0.03em]"
            style={{ color: 'var(--text-primary)' }}
          >
            Your Koma Profile
          </h1>

          <p
            className="relative z-[1] mt-2.5 max-w-[330px] text-[14.5px] leading-[1.55]"
            style={{ color: 'var(--text-secondary)' }}
          >
            Sign in to sync your shelves, reading stats, and personal archive.
          </p>

          <div className="relative z-[1] mt-8 flex w-full max-w-[320px] flex-col gap-3">
            <button
              type="button"
              onClick={() => openAuth('signin')}
              className="koma-auth-primary-btn h-[50px] w-full rounded-full border-none text-[14.5px] font-bold"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setIsGuestSettingsOpen(true);
                window.scrollTo({ top: 0, behavior: 'instant' });
              }}
              className="inline-flex h-[48px] w-full items-center justify-center gap-2 rounded-full text-[14px] font-semibold transition-colors hover:bg-[var(--bg-subtle)] active:scale-[0.985]"
              style={{
                backgroundColor: 'transparent',
                border: '1px solid var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <Settings size={16} strokeWidth={1.9} aria-hidden="true" />
              <span>Settings</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const initials = getUserInitials(currentUser.name);
  const joinedYear = getJoinedYear(currentUser.joinedAt);
  const defaultBanner = presets.defaultProfileBanner;
  const bannerSrc = currentUser.banner || defaultBanner;
  const displayBio = currentUser.bio.trim();

  // Compact Asymmetric Mobile Identity Header + Refined Sticky Desktop Identity Sidebar
  const renderIdentityBlock = (isDesktopSidebar: boolean) => {
    if (!isDesktopSidebar) {
      return (
        <div className="relative">
          {/* Compact Seamless Banner (safe-area-aware height, ZERO top-left back arrow!) */}
          <div
            className="relative w-full overflow-hidden"
            style={{ height: 'calc(124px + env(safe-area-inset-top))' }}
          >
            {bannerSrc ? (
              <img
                src={bannerSrc}
                alt=""
                draggable={false}
                className="h-full w-full object-cover object-center select-none"
              />
            ) : (
              <div
                aria-hidden="true"
                className="h-full w-full"
                style={{
                  background:
                    'radial-gradient(circle at 28% 25%, rgba(200, 138, 85, 0.28), rgba(20, 20, 19, 0.85))',
                }}
              />
            )}
            <div
              aria-hidden="true"
              className="koma-profile-banner-veil pointer-events-none absolute inset-0"
            />
            <div
              aria-hidden="true"
              className="koma-profile-banner-fade pointer-events-none absolute inset-x-0 top-0"
              style={{ bottom: '-2px' }}
            />

            {/* Subtle Top-Left Frosted Brand Pill (NO back arrow) */}
            <button
              type="button"
              onClick={() => navigateTo('home')}
              aria-label="Koma home"
              className="koma-profile-brand-pill absolute left-4 z-20 inline-flex h-[32px] items-center gap-1.5 rounded-full px-2.5 active:scale-[0.95]"
              style={{ top: 'calc(12px + env(safe-area-inset-top))' }}
            >
              <span
                className="inline-flex h-[18px] w-[18px] items-center justify-center rounded-[5px]"
                style={{ border: '1.25px solid currentColor' }}
                aria-hidden="true"
              >
                <svg
                  width="9"
                  height="9"
                  viewBox="0 0 14 14"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M4.2 2.8V11.2M10.1 2.8L4.9 7.1L10.3 11.2"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span className="inline-flex items-baseline text-[13.5px] font-extrabold tracking-[-0.03em] leading-none">
                Koma
                <span
                  className="ml-[1.5px] inline-block h-[3.5px] w-[3.5px] rounded-[1px]"
                  style={{ backgroundColor: '#C88A55' }}
                  aria-hidden="true"
                />
              </span>
            </button>

            {/* Single Top-Right Frosted Edit Button */}
            <button
              type="button"
              onClick={() => setIsEditProfileOpen(true)}
              aria-label="Edit profile and banner"
              className="koma-profile-edit-btn absolute right-4 z-20 inline-flex h-[34px] w-[34px] items-center justify-center rounded-full active:scale-[0.94]"
              style={{ top: 'calc(12px + env(safe-area-inset-top))' }}
            >
              <Pencil size={14.5} strokeWidth={2} aria-hidden="true" />
            </button>
          </div>

          {/* Compact Overlapping Asymmetric Row: 76px Avatar (left) + Name & Handle (right) */}
          <div className="relative z-[2] -mt-[34px] flex items-end gap-[14px] px-[18px]">
            <button
              type="button"
              onClick={() => setIsEditProfileOpen(true)}
              aria-label="Change avatar and edit profile"
              className="group relative h-[76px] w-[76px] shrink-0 overflow-hidden rounded-full border-none p-0 transition-transform active:scale-[0.96]"
              style={{
                border: '2px solid #C88A55',
                background:
                  'linear-gradient(145deg, rgba(200, 138, 85, 0.3), rgba(200, 138, 85, 0.12))',
                boxShadow: '0 10px 24px rgba(0, 0, 0, 0.28)',
              }}
            >
              {currentUser.avatar ? (
                <img
                  src={currentUser.avatar}
                  alt={currentUser.name}
                  className="h-full w-full object-cover object-[center_18%] transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <span
                  className="flex h-full w-full items-center justify-center text-[22px] font-extrabold tracking-[-0.02em]"
                  style={{ color: '#C88A55' }}
                >
                  {initials}
                </span>
              )}
            </button>

            <div className="min-w-0 flex-1 pb-[3px]">
              <h1
                className="truncate text-[20px] font-extrabold leading-[1.18] tracking-[-0.022em]"
                style={{ color: 'var(--text-primary)' }}
              >
                {currentUser.name}
              </h1>
              <p
                className="mt-[3px] truncate text-[12px] leading-[1.35]"
                style={{ color: 'var(--text-muted)' }}
              >
                @{currentUser.username} · Member since {joinedYear}
              </p>
            </div>
          </div>

          {displayBio.length > 0 && (
            <p
              className="px-[18px] pt-[10px] text-[13px] leading-[1.48]"
              style={{ color: 'var(--text-secondary)' }}
            >
              {displayBio}
            </p>
          )}
        </div>
      );
    }

    return (
      <div
        className="relative overflow-hidden rounded-[26px] pb-6"
        style={{ backgroundColor: 'var(--bg-canvas)' }}
      >
        {/* Seamless Custom Banner (NO top-left back arrow, NO seam/wave!) */}
        <div className="relative h-[152px] w-full overflow-hidden rounded-t-[26px]">
          {bannerSrc ? (
            <img
              src={bannerSrc}
              alt=""
              draggable={false}
              className="h-full w-full object-cover object-center select-none"
            />
          ) : (
            <div
              aria-hidden="true"
              className="h-full w-full"
              style={{
                background:
                  'radial-gradient(circle at 28% 25%, rgba(200, 138, 85, 0.28), rgba(20, 20, 19, 0.85))',
              }}
            />
          )}
          <div
            aria-hidden="true"
            className="koma-profile-banner-veil pointer-events-none absolute inset-0"
          />
          <div
            aria-hidden="true"
            className="koma-profile-banner-fade pointer-events-none absolute inset-x-0 top-0"
            style={{ bottom: '-2px' }}
          />

          <button
            type="button"
            onClick={() => setIsEditProfileOpen(true)}
            aria-label="Edit profile and banner"
            className="koma-profile-edit-btn absolute right-4 top-3.5 z-20 inline-flex h-[34px] w-[34px] items-center justify-center rounded-full active:scale-[0.94]"
          >
            <Pencil size={14.5} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        {/* Desktop Identity Lockup — NO duplicate pencil badge on avatar! */}
        <div className="relative z-[2] -mt-[42px] flex flex-col items-center px-5 text-center">
          <button
            type="button"
            onClick={() => setIsEditProfileOpen(true)}
            aria-label="Change avatar and edit profile"
            className="group relative h-[82px] w-[82px] overflow-hidden rounded-full border-none p-0 transition-transform active:scale-[0.96]"
            style={{
              border: '2px solid #C88A55',
              background:
                'linear-gradient(145deg, rgba(200, 138, 85, 0.3), rgba(200, 138, 85, 0.12))',
              boxShadow: '0 10px 26px rgba(0, 0, 0, 0.28)',
            }}
          >
            {currentUser.avatar ? (
              <img
                src={currentUser.avatar}
                alt={currentUser.name}
                className="h-full w-full object-cover object-[center_18%] transition-transform duration-300 group-hover:scale-105"
              />
            ) : (
              <span
                className="flex h-full w-full items-center justify-center text-[24px] font-extrabold tracking-[-0.02em]"
                style={{ color: '#C88A55' }}
              >
                {initials}
              </span>
            )}
          </button>

          <h1
            className="mt-3 max-w-full truncate text-[21px] font-extrabold leading-[1.2] tracking-[-0.02em]"
            style={{ color: 'var(--text-primary)' }}
          >
            {currentUser.name}
          </h1>

          <p
            className="mt-[3px] text-[12.5px] leading-[1.4]"
            style={{ color: 'var(--text-muted)' }}
          >
            @{currentUser.username} · Member since {joinedYear}
          </p>

          {displayBio.length > 0 && (
            <p
              className="mt-[6px] max-w-[300px] text-[13px] leading-[1.5]"
              style={{ color: 'var(--text-secondary)' }}
            >
              {displayBio}
            </p>
          )}

          <button
            type="button"
            onClick={() => setIsEditProfileOpen(true)}
            className="mt-4 inline-flex h-[38px] items-center gap-2 rounded-full px-5 text-[13px] font-semibold transition-colors hover:bg-[var(--bg-subtle)] active:scale-[0.97]"
            style={{
              backgroundColor: 'transparent',
              border: '1px solid var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            <Pencil size={14} strokeWidth={1.9} aria-hidden="true" />
            <span>Edit Profile</span>
          </button>
        </div>
      </div>
    );
  };

  // Smooth Sliding 2-Tab Segmented Pill (Profile | Settings)
  const renderSegmentedTabs = (isDesktop: boolean) => (
    <div
      role="tablist"
      aria-label="Profile studio sections"
      className={`relative grid h-[42px] grid-cols-2 items-center rounded-full p-1 ${
        isDesktop ? 'mb-6 max-w-[380px]' : 'mx-[18px] mb-[18px] mt-[14px]'
      }`}
      style={{
        backgroundColor: 'var(--bg-subtle)',
      }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1 left-1 top-1 w-[calc(50%-4px)] rounded-full"
        style={{
          backgroundColor: '#C88A55',
          transform: `translateX(${activeTab === 'settings' ? 100 : 0}%)`,
          transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === 'profile'}
        onClick={() => setActiveTab('profile')}
        className="relative z-[1] inline-flex h-full items-center justify-center gap-1.5 rounded-full border-none bg-transparent text-[13.5px] transition-colors"
        style={{
          color: activeTab === 'profile' ? '#141413' : 'var(--text-secondary)',
          fontWeight: activeTab === 'profile' ? 700 : 600,
        }}
      >
        <User size={15} strokeWidth={2} aria-hidden="true" />
        <span>Profile</span>
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === 'settings'}
        onClick={() => setActiveTab('settings')}
        className="relative z-[1] inline-flex h-full items-center justify-center gap-1.5 rounded-full border-none bg-transparent text-[13.5px] transition-colors"
        style={{
          color: activeTab === 'settings' ? '#141413' : 'var(--text-secondary)',
          fontWeight: activeTab === 'settings' ? 700 : 600,
        }}
      >
        <Settings size={15} strokeWidth={2} aria-hidden="true" />
        <span>Settings</span>
      </button>
    </div>
  );

  // TAB 1 — PROFILE (ZERO boxes, ZERO hairlines, engagement-ranked Favorites & Glowing Shelves!)
  const renderProfileTab = () => (
    <div
      key="tab-profile"
      className="koma-tab-settle flex flex-col gap-[24px] px-[18px] lg:px-0"
    >
      {/* 1. CURRENTLY READING */}
      <section aria-label="Currently Reading">
        <SectionEyebrow>Currently Reading</SectionEyebrow>

        {latestRead ? (
          <div className="mt-3 flex items-center gap-[15px]">
            <button
              type="button"
              onClick={() => openMangaDetail(latestRead.series.id)}
              aria-label={`Open ${latestRead.series.title}`}
              className="h-[100px] w-[74px] shrink-0 overflow-hidden rounded-[12px] border-none p-0 transition-transform active:scale-[0.96]"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                boxShadow: '0 10px 24px -10px rgba(0, 0, 0, 0.35)',
              }}
            >
              <img
                src={latestRead.series.cover}
                alt={latestRead.series.title}
                className="h-full w-full object-cover object-[center_18%]"
              />
            </button>

            <div className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => openMangaDetail(latestRead.series.id)}
                className="block w-full truncate border-none bg-transparent p-0 text-left text-[16px] font-bold leading-[1.28] tracking-[-0.015em]"
                style={{ color: 'var(--text-primary)' }}
              >
                {latestRead.series.title}
              </button>

              <p
                className="mt-[3px] text-[12.5px] tabular-nums"
                style={{ color: 'var(--text-secondary)' }}
              >
                Ch. {latestRead.entry.chapterNumber} of {latestRead.totalChapters} ·{' '}
                {latestRead.relTime}
              </p>

              <div
                className="mt-2.5 h-[5px] w-full overflow-hidden rounded-full"
                style={{ backgroundColor: 'var(--bg-subtle)' }}
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${latestRead.pct}%`,
                    backgroundColor: '#C88A55',
                  }}
                />
              </div>

              <button
                type="button"
                onClick={() =>
                  openReader(
                    latestRead.series.id,
                    latestRead.entry.chapterNumber,
                    latestRead.entry.page || 1
                  )
                }
                className="koma-auth-primary-btn mt-3 inline-flex h-[34px] items-center gap-1.5 rounded-full border-none px-4 text-[12.5px] font-bold"
              >
                <span>Resume</span>
                <ArrowRight size={13.5} strokeWidth={2.4} aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-3 flex items-center justify-between gap-4 py-1">
            <div>
              <p
                className="text-[15px] font-bold"
                style={{ color: 'var(--text-primary)' }}
              >
                No active chapter yet
              </p>
              <p
                className="mt-0.5 text-[13px]"
                style={{ color: 'var(--text-secondary)' }}
              >
                Pick a story and resume right from your last panel.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('explore')}
              className="koma-auth-primary-btn inline-flex h-[36px] shrink-0 items-center gap-1.5 rounded-full border-none px-4 text-[12.5px] font-bold"
            >
              <span>Explore</span>
              <ArrowRight size={13.5} strokeWidth={2.4} aria-hidden="true" />
            </button>
          </div>
        )}
      </section>

      {/* 2. TOP FAVORITES (Auto-Ranked by Live Engagement · Max 3) */}
      <section aria-label="Top Favorites">
        <div className="flex items-center justify-between">
          <SectionEyebrow hint="Most read">Top Favorites</SectionEyebrow>
          <button
            type="button"
            onClick={() => openLibraryWithTab('favorites')}
            className="inline-flex items-center gap-1 border-none bg-transparent p-0 text-[12.5px] font-semibold transition-opacity hover:opacity-80"
            style={{ color: '#C88A55' }}
          >
            <span>See all</span>
            <ArrowRight size={13} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>

        {topFavorites.length > 0 ? (
          <div className="mt-3 grid grid-cols-3 gap-[11px] sm:gap-4">
            {topFavorites.map((series) => (
              <button
                key={series.id}
                type="button"
                onClick={() => openMangaDetail(series.id)}
                className="group flex min-w-0 flex-col border-none bg-transparent p-0 text-left active:scale-[0.97]"
              >
                <div
                  className="aspect-[3/4] w-full overflow-hidden rounded-[14px]"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    boxShadow: '0 10px 22px -12px rgba(0, 0, 0, 0.35)',
                  }}
                >
                  <img
                    src={series.cover}
                    alt={series.title}
                    className="koma-card-img h-full w-full object-cover object-[center_18%]"
                  />
                </div>
                <span
                  className="mt-[7px] w-full truncate text-[12.5px] font-semibold leading-[1.3]"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {series.title}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-3 flex items-center justify-between gap-3 py-1">
            <p
              className="text-[13px] leading-[1.45]"
              style={{ color: 'var(--text-secondary)' }}
            >
              Favorite any series in Manga Detail to rank your top reads here.
            </p>
            <button
              type="button"
              onClick={() => navigateTo('explore')}
              className="inline-flex h-[32px] shrink-0 items-center gap-1 rounded-full border-none px-3.5 text-[12px] font-bold transition-colors hover:bg-[#B87A45]"
              style={{ backgroundColor: '#C88A55', color: '#141413' }}
            >
              <span>Explore Catalog</span>
              <ArrowRight size={12} strokeWidth={2.3} aria-hidden="true" />
            </button>
          </div>
        )}
      </section>

      {/* 3. READING TASTE (Dynamic Genre DNA Spectrum) */}
      <section aria-label="Reading Taste">
        <SectionEyebrow>Reading Taste</SectionEyebrow>

        {readingTaste.length > 0 ? (
          <div className="mt-[11px]">
            <div
              className="flex h-[7px] w-full gap-[3px] overflow-hidden rounded-full"
              aria-hidden="true"
            >
              {readingTaste.map((seg, idx) => (
                <span
                  key={seg.genre}
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${seg.percent}%`,
                    backgroundColor: tasteColors[idx] ?? '#C88A55',
                  }}
                />
              ))}
            </div>

            <div
              className="mt-[9px] flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[12px] tabular-nums"
              style={{ color: 'var(--text-secondary)' }}
            >
              {readingTaste.map((seg, idx) => (
                <span key={seg.genre} className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="h-[6px] w-[6px] shrink-0 rounded-full"
                    style={{ backgroundColor: tasteColors[idx] ?? '#C88A55' }}
                  />
                  <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                    {seg.genre}
                  </span>
                  <span>{seg.percent}%</span>
                </span>
              ))}
            </div>
          </div>
        ) : (
          <p
            className="mt-2.5 text-[13px]"
            style={{ color: 'var(--text-secondary)' }}
          >
            Read or save a few series to map your taste.
          </p>
        )}
      </section>

      {/* 4. FEATURED SHELVES (Favorited Shelves · Auto-Ranked by Engagement · Soft Caramel Glow) */}
      <section aria-label="Featured Shelves">
        <div className="flex items-center justify-between">
          <SectionEyebrow hint="Most visited">Featured Shelves</SectionEyebrow>
          <button
            type="button"
            onClick={() => openLibraryWithTab('shelves')}
            className="inline-flex items-center gap-1 border-none bg-transparent p-0 text-[12.5px] font-semibold transition-opacity hover:opacity-80"
            style={{ color: '#C88A55' }}
          >
            <span>See all</span>
            <ArrowRight size={13} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>

        {featuredShelves.length > 0 ? (
          <div className="mt-3 flex flex-col gap-3">
            {featuredShelves.map((shelf) => (
              <button
                key={shelf.id}
                type="button"
                onClick={() => openShelfDetail(shelf.id)}
                className="koma-shelf-fav-wash group -mx-[10px] flex w-[calc(100%+20px)] items-center gap-3.5 rounded-[18px] border-none px-[10px] py-[8px] text-left transition-opacity active:opacity-80"
              >
                <span className="koma-shelf-fav-cover shrink-0">
                  <ShelfCoverVisual
                    shelf={shelf}
                    catalogMap={catalogMap}
                    size="profile"
                  />
                </span>

                <div className="min-w-0 flex-1">
                  <p
                    className="flex items-center gap-1.5 text-[15px] font-bold leading-[1.3] tracking-[-0.015em]"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <span className="truncate">{shelf.name}</span>
                    <Star
                      size={12.5}
                      fill="#C88A55"
                      stroke="#C88A55"
                      className="shrink-0"
                      style={{
                        filter: 'drop-shadow(0 0 6px rgba(200, 138, 85, 0.58))',
                      }}
                      aria-hidden="true"
                    />
                  </p>
                  <p
                    className="mt-1 text-[12px] tabular-nums"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <span style={{ color: '#C88A55', fontWeight: 600 }}>
                      {formatShelfCountLabel(shelf.mangaIds.length)}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>{formatShelfRelativeTime(shelf.updatedAt)}</span>
                  </p>
                </div>

                <ChevronRight
                  size={18}
                  strokeWidth={1.9}
                  className="shrink-0 transition-transform duration-200 group-hover:translate-x-[3px] group-hover:text-[#C88A55]"
                  style={{ color: 'var(--text-muted)' }}
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-3 flex items-center justify-between gap-3 py-1">
            <p
              className="text-[13px] leading-[1.45]"
              style={{ color: 'var(--text-secondary)' }}
            >
              Favorite a shelf in Library to spotlight it here.
            </p>
            <button
              type="button"
              onClick={() => openLibraryWithTab('shelves')}
              className="inline-flex h-[32px] shrink-0 items-center gap-1 rounded-full border-none px-3.5 text-[12px] font-bold transition-colors hover:bg-[#B87A45]"
              style={{ backgroundColor: '#C88A55', color: '#141413' }}
            >
              <span>Open Shelves</span>
              <ArrowRight size={12} strokeWidth={2.3} aria-hidden="true" />
            </button>
          </div>
        )}
      </section>

      <ProfileColophonFooter />
    </div>
  );

  return (
    <div
      className="koma-page-enter relative min-h-dvh w-full overflow-x-clip pb-[84px] lg:pb-12"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      {/* MOBILE (< 1024px) — Single Open-Canvas Column */}
      <div className="lg:hidden">
        {renderIdentityBlock(false)}
        {renderSegmentedTabs(false)}
        {activeTab === 'profile' ? renderProfileTab() : renderSettingsContent(false)}
      </div>

      {/* DESKTOP (>= 1024px) — Refined 2-Column Editorial Studio */}
      <div className="mx-auto hidden max-w-[1140px] grid-cols-[340px_1fr] items-start gap-[48px] px-8 pt-[96px] lg:grid">
        <aside className="sticky top-[92px]">
          {renderIdentityBlock(true)}
        </aside>
        <div className="min-w-0 max-w-[660px] pt-2">
          {renderSegmentedTabs(true)}
          {activeTab === 'profile' ? renderProfileTab() : renderSettingsContent(false)}
        </div>
      </div>

      <EditProfileSheet
        isOpen={isEditProfileOpen}
        user={currentUser}
        onClose={() => setIsEditProfileOpen(false)}
        onSave={updateProfile}
        acquireOverlayLock={acquireOverlayLock}
        showToast={showToast}
      />

      <ClearHistoryModal
        open={isClearHistoryOpen}
        onCancel={() => setIsClearHistoryOpen(false)}
        onConfirm={handleConfirmClearHistory}
      />

      <SignOutModal
        open={isSignOutOpen}
        onCancel={() => setIsSignOutOpen(false)}
        onConfirm={handleConfirmSignOut}
        acquireOverlayLock={acquireOverlayLock}
      />
    </div>
  );
}
