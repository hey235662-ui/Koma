import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Camera, Check, ImagePlus, Loader2, X } from 'lucide-react';
import {
  type KomaUser,
  getUserInitials,
  sanitizeUsernameInput,
} from '../../data/auth';
import { compressProfileImageFile } from '../../data/settings';
import { useDraggableSheet } from '../../hooks/useDraggableSheet';
import { komaApi } from '../../services/komaApi';
import type { ToastOptions } from '../common/ToastPortal';

interface EditProfileSheetProps {
  isOpen: boolean;
  user: KomaUser;
  onClose: () => void;
  onSave: (patch: {
    name: string;
    username: string;
    bio: string;
    avatar?: string;
    banner?: string;
  }) => { ok: true } | { ok: false; field: 'name' | 'username'; error: string };
  acquireOverlayLock: () => () => void;
  showToast: (message: string, options?: ToastOptions) => void;
}

export function EditProfileSheet({
  isOpen,
  user,
  onClose,
  onSave,
  acquireOverlayLock,
  showToast,
}: EditProfileSheetProps) {
  const defaultBanner = useMemo(() => komaApi.getDefaultProfileBanner(), []);
  const bannerPresets = useMemo(() => komaApi.getProfileBannerPresets(), []);
  const avatarPresets = useMemo(() => komaApi.getProfileAvatarPresets(), []);

  const [name, setName] = useState(user.name);
  const [username, setUsername] = useState(user.username);
  const [bio, setBio] = useState(user.bio);
  const [avatar, setAvatar] = useState<string | undefined>(user.avatar);
  const [banner, setBanner] = useState<string>(user.banner || defaultBanner);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [error, setError] = useState<{ field: 'name' | 'username'; message: string } | null>(
    null
  );

  const bannerInputRef = useRef<HTMLInputElement | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const {
    isMounted,
    sheetState,
    sheetRef,
    backdropRef,
    scrollBodyRef,
    handleHandlers,
    bodyHandlers,
  } = useDraggableSheet({
    isOpen,
    onClose,
    acquireOverlayLock,
  });

  useEffect(() => {
    if (!isOpen) return;
    setName(user.name);
    setUsername(user.username);
    setBio(user.bio);
    setAvatar(user.avatar);
    setBanner(user.banner || defaultBanner);
    setError(null);
    setIsUploadingBanner(false);
    setIsUploadingAvatar(false);
  }, [isOpen, user, defaultBanner]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const handleBannerUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please pick an image file', { variant: 'warning' });
      return;
    }
    setIsUploadingBanner(true);
    try {
      const compressed = await compressProfileImageFile(file, { kind: 'banner' });
      setBanner(compressed);
    } catch {
      showToast('Could not process banner image', { variant: 'error' });
    } finally {
      setIsUploadingBanner(false);
    }
  };

  const handleAvatarUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please pick an image file', { variant: 'warning' });
      return;
    }
    setIsUploadingAvatar(true);
    try {
      const compressed = await compressProfileImageFile(file, { kind: 'avatar' });
      setAvatar(compressed);
    } catch {
      showToast('Could not process avatar image', { variant: 'error' });
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = onSave({
      name,
      username,
      bio,
      avatar,
      banner,
    });
    if (!res.ok) {
      setError({ field: res.field, message: res.error });
      return;
    }
    showToast('Profile updated', { variant: 'success' });
    onClose();
  };

  if (!isMounted || typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[140] flex items-end justify-center md:items-center md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-profile-sheet-title"
    >
      <div
        ref={backdropRef}
        data-state={sheetState}
        onClick={onClose}
        className="koma-filter-backdrop fixed inset-0"
      />

      <div
        ref={sheetRef}
        data-state={sheetState}
        className="koma-filter-sheet relative z-[1] flex max-h-[90svh] flex-col overflow-hidden md:max-h-[86vh] md:max-w-[500px]"
      >
        {/* Hidden real file inputs */}
        <input
          ref={bannerInputRef}
          type="file"
          accept="image/*"
          onChange={handleBannerUpload}
          className="hidden"
          aria-hidden="true"
        />
        <input
          ref={avatarInputRef}
          type="file"
          accept="image/*"
          onChange={handleAvatarUpload}
          className="hidden"
          aria-hidden="true"
        />

        {/* Drag Handle (Mobile only) */}
        <div
          {...handleHandlers}
          className="flex touch-none flex-col items-center pt-2.5 pb-1 md:hidden"
        >
          <span
            aria-hidden="true"
            className="h-[4px] w-[38px] rounded-full"
            style={{ backgroundColor: 'var(--filter-handle)' }}
          />
        </div>

        {/* Sheet Header */}
        <div
          {...handleHandlers}
          className="flex items-center justify-between px-5 pb-3 pt-2.5 md:pt-5"
        >
          <div>
            <p
              className="text-[10px] font-bold uppercase tracking-[0.14em]"
              style={{ color: '#C88A55' }}
            >
              Identity
            </p>
            <h2
              id="edit-profile-sheet-title"
              className="text-[19px] font-extrabold leading-[1.2] tracking-[-0.02em]"
              style={{ color: 'var(--text-primary)' }}
            >
              Edit Profile & Banner
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit profile"
            className="koma-filter-close-btn inline-flex h-[36px] w-[36px] items-center justify-center rounded-full border-none"
          >
            <X size={18} strokeWidth={1.9} />
          </button>
        </div>

        {/* Scrollable Body — Hairline-free open spacing */}
        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div
            ref={scrollBodyRef}
            {...bodyHandlers}
            className="no-scrollbar flex-1 space-y-6 overflow-y-auto px-5 pb-5 pt-1"
          >
            {/* Banner Customizer */}
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <span
                  className="text-[11px] font-bold uppercase tracking-[0.12em]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Banner Artwork
                </span>
                <button
                  type="button"
                  onClick={() => bannerInputRef.current?.click()}
                  disabled={isUploadingBanner}
                  className="inline-flex items-center gap-1.5 rounded-full border-none bg-transparent px-1 py-0.5 text-[12px] font-semibold transition-opacity hover:opacity-80 disabled:opacity-50"
                  style={{ color: '#C88A55' }}
                >
                  {isUploadingBanner ? (
                    <Loader2 size={13} className="koma-spinner" aria-hidden="true" />
                  ) : (
                    <ImagePlus size={13} strokeWidth={2} aria-hidden="true" />
                  )}
                  <span>Upload Banner</span>
                </button>
              </div>

              <div className="relative h-[108px] w-full overflow-hidden rounded-[16px]">
                {banner ? (
                  <img
                    src={banner}
                    alt="Profile banner preview"
                    className="h-full w-full object-cover object-center"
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
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%]"
                  style={{
                    background:
                      'linear-gradient(to top, var(--bg-surface) 0%, transparent 100%)',
                  }}
                />
              </div>

              {bannerPresets.length > 0 && (
                <div className="no-scrollbar mt-2.5 flex gap-2 overflow-x-auto pb-1">
                  {bannerPresets.map((preset) => {
                    const selected = banner === preset.src;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setBanner(preset.src)}
                        aria-label={`Use ${preset.label} banner`}
                        className="relative h-[44px] w-[76px] shrink-0 overflow-hidden rounded-[10px] border-none p-0 transition-transform active:scale-[0.95]"
                        style={{
                          outline: selected ? '2px solid #C88A55' : 'none',
                          outlineOffset: '2px',
                        }}
                      >
                        <img
                          src={preset.src}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Avatar Customizer */}
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <span
                  className="text-[11px] font-bold uppercase tracking-[0.12em]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Avatar
                </span>
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  disabled={isUploadingAvatar}
                  className="inline-flex items-center gap-1.5 rounded-full border-none bg-transparent px-1 py-0.5 text-[12px] font-semibold transition-opacity hover:opacity-80 disabled:opacity-50"
                  style={{ color: '#C88A55' }}
                >
                  {isUploadingAvatar ? (
                    <Loader2 size={13} className="koma-spinner" aria-hidden="true" />
                  ) : (
                    <Camera size={13} strokeWidth={2} aria-hidden="true" />
                  )}
                  <span>Upload Photo</span>
                </button>
              </div>

              <div className="flex items-center gap-3.5">
                <div
                  className="relative h-[60px] w-[60px] shrink-0 overflow-hidden rounded-full"
                  style={{
                    border: '2px solid #C88A55',
                    background:
                      'linear-gradient(145deg, rgba(200, 138, 85, 0.28), rgba(200, 138, 85, 0.1))',
                  }}
                >
                  {avatar ? (
                    <img
                      src={avatar}
                      alt="Avatar preview"
                      className="h-full w-full object-cover object-[center_18%]"
                    />
                  ) : (
                    <span
                      className="flex h-full w-full items-center justify-center text-[19px] font-extrabold"
                      style={{ color: '#C88A55' }}
                    >
                      {getUserInitials(name || user.name)}
                    </span>
                  )}
                </div>

                <div className="no-scrollbar flex flex-1 items-center gap-2 overflow-x-auto px-1 py-1.5 sm:flex-wrap sm:overflow-visible">
                  <button
                    type="button"
                    onClick={() => setAvatar(undefined)}
                    aria-label="Use initials avatar"
                    className="relative inline-flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full border-none text-[12px] font-extrabold transition-transform active:scale-[0.94] sm:h-[38px] sm:w-[38px]"
                    style={{
                      backgroundColor: 'rgba(200, 138, 85, 0.16)',
                      color: '#C88A55',
                      outline: !avatar ? '2px solid #C88A55' : 'none',
                      outlineOffset: '2px',
                    }}
                  >
                    {getUserInitials(name || user.name)}
                  </button>

                  {avatarPresets.map((preset) => {
                    const selected = avatar === preset.src;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setAvatar(preset.src)}
                        aria-label={`Use ${preset.label} avatar`}
                        className="relative h-[40px] w-[40px] shrink-0 overflow-hidden rounded-full border-none p-0 transition-transform active:scale-[0.94] sm:h-[38px] sm:w-[38px]"
                        style={{
                          outline: selected ? '2px solid #C88A55' : 'none',
                          outlineOffset: '2px',
                        }}
                      >
                        <img
                          src={preset.src}
                          alt=""
                          className="h-full w-full object-cover object-[center_18%]"
                        />
                        {selected && (
                          <span
                            className="absolute inset-0 flex items-center justify-center bg-black/35"
                            aria-hidden="true"
                          >
                            <Check size={14} strokeWidth={2.6} color="#FFFFFF" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Pill Inputs matching AuthPage */}
            <div className="space-y-3.5">
              <div>
                <label
                  htmlFor="edit-profile-name"
                  className="mb-1.5 block px-1 text-[11px] font-bold uppercase tracking-[0.12em]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Display Name
                </label>
                <input
                  id="edit-profile-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (error?.field === 'name') setError(null);
                  }}
                  placeholder="Your display name"
                  data-invalid={error?.field === 'name' ? 'true' : 'false'}
                  className="koma-auth-input h-[48px] w-full rounded-full px-[18px] text-[14px]"
                />
                {error?.field === 'name' && (
                  <p
                    role="alert"
                    className="mt-1.5 px-3 text-[12px] font-medium"
                    style={{ color: '#D96B5E' }}
                  >
                    {error.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="edit-profile-username"
                  className="mb-1.5 block px-1 text-[11px] font-bold uppercase tracking-[0.12em]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Username
                </label>
                <div className="relative">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-[18px] top-1/2 -translate-y-1/2 text-[14px] font-semibold"
                    style={{ color: '#C88A55' }}
                  >
                    @
                  </span>
                  <input
                    id="edit-profile-username"
                    type="text"
                    value={username}
                    onChange={(e) => {
                      setUsername(sanitizeUsernameInput(e.target.value));
                      if (error?.field === 'username') setError(null);
                    }}
                    placeholder="username"
                    data-invalid={error?.field === 'username' ? 'true' : 'false'}
                    className="koma-auth-input h-[48px] w-full rounded-full pl-[36px] pr-[18px] text-[14px]"
                  />
                </div>
                {error?.field === 'username' && (
                  <p
                    role="alert"
                    className="mt-1.5 px-3 text-[12px] font-medium"
                    style={{ color: '#D96B5E' }}
                  >
                    {error.message}
                  </p>
                )}
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between px-1">
                  <label
                    htmlFor="edit-profile-bio"
                    className="text-[11px] font-bold uppercase tracking-[0.12em]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Bio
                  </label>
                  <span
                    className="text-[11px] tabular-nums"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {bio.length}/90
                  </span>
                </div>
                <textarea
                  id="edit-profile-bio"
                  rows={2}
                  maxLength={90}
                  value={bio}
                  onChange={(e) => setBio(e.target.value.slice(0, 90))}
                  placeholder="Late-night manga reader & collector."
                  className="koma-auth-input w-full resize-none rounded-[20px] px-[18px] py-3 text-[14px] leading-[1.45]"
                />
              </div>
            </div>
          </div>

          {/* Sticky Footer Save Pill */}
          <div
            className="px-5 pt-3"
            style={{
              paddingBottom: 'calc(18px + env(safe-area-inset-bottom))',
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            <button
              type="submit"
              className="koma-auth-primary-btn h-[50px] w-full rounded-full border-none text-[14.5px] font-bold"
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
