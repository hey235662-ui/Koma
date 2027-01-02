import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, Check, ImagePlus, Loader2 } from 'lucide-react';
import {
  type KomaUser,
  getUserInitials,
  sanitizeUsernameInput,
} from '../../data/auth';
import {
  type EditProfileTab,
  compressProfileImageFile,
  getCustomAvatarOption,
  resolveEditProfileTabOnError,
} from '../../data/settings';
import { useKoma } from '../../context/KomaContext';
import { SmartBottomSheet } from '../common/SmartBottomSheet';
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
  }) => Promise<
    | { ok: true }
    | { ok: false; field: 'name' | 'username' | 'general'; error: string }
  >;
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
  const { presets } = useKoma();
  const defaultBanner = presets.defaultProfileBanner;
  const bannerPresets = presets.profileBanners;
  const avatarPresets = presets.profileAvatars;

  const [activeTab, setActiveTab] = useState<EditProfileTab>('info');
  const [name, setName] = useState(user.name);
  const [username, setUsername] = useState(user.username);
  const [bio, setBio] = useState(user.bio);
  const [avatar, setAvatar] = useState<string | undefined>(user.avatar);
  const [customAvatar, setCustomAvatar] = useState<string | undefined>(() =>
    getCustomAvatarOption(user.avatar, avatarPresets)
  );
  const [banner, setBanner] = useState<string>(user.banner || defaultBanner);
  const [isUploadingBanner, setIsUploadingBanner] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<{
    field: 'name' | 'username' | 'general';
    message: string;
  } | null>(null);

  const bannerInputRef = useRef<HTMLInputElement | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab('info');
    setName(user.name);
    setUsername(user.username);
    setBio(user.bio);
    setAvatar(user.avatar);
    setCustomAvatar(getCustomAvatarOption(user.avatar, avatarPresets));
    setBanner(user.banner || defaultBanner);
    setError(null);
    setIsSaving(false);
    setIsUploadingBanner(false);
    setIsUploadingAvatar(false);
  }, [isOpen, user, defaultBanner, avatarPresets]);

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
      setCustomAvatar(compressed);
      setAvatar(compressed);
    } catch {
      showToast('Could not process avatar image', { variant: 'error' });
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSaving || isUploadingBanner || isUploadingAvatar) return;
    setIsSaving(true);
    setError(null);
    try {
      const res = await onSave({
        name,
        username,
        bio,
        avatar,
        banner,
      });
      if (!res.ok) {
        setError({ field: res.field, message: res.error });
        if (res.field === 'general') {
          setActiveTab('info');
        } else {
          const errField = res.field;
          setActiveTab((prev) => resolveEditProfileTabOnError(prev, errField));
        }
        return;
      }
      showToast('Profile updated', { variant: 'success' });
      onClose();
    } catch {
      setError({
        field: 'general',
        message: 'Could not save profile changes. Please try again.',
      });
      setActiveTab('info');
    } finally {
      setIsSaving(false);
    }
  };

  const tabSwitcher = (
    <div className="px-5 pb-3.5 md:px-6">
      <div
        role="tablist"
        aria-label="Edit profile sections"
        className="relative grid h-[40px] grid-cols-2 items-center rounded-full p-1"
        style={{ backgroundColor: 'var(--bg-subtle)' }}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-1 left-1 top-1 w-[calc(50%-4px)] rounded-full"
          style={{
            backgroundColor: '#C88A55',
            transform: `translateX(${activeTab === 'appearance' ? 100 : 0}%)`,
            transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'info'}
          onClick={() => setActiveTab('info')}
          className="relative z-[1] inline-flex h-full items-center justify-center rounded-full border-none bg-transparent text-[13px] transition-colors"
          style={{
            color: activeTab === 'info' ? '#141413' : 'var(--text-secondary)',
            fontWeight: activeTab === 'info' ? 700 : 600,
          }}
        >
          Info
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'appearance'}
          onClick={() => setActiveTab('appearance')}
          className="relative z-[1] inline-flex h-full items-center justify-center rounded-full border-none bg-transparent text-[13px] transition-colors"
          style={{
            color: activeTab === 'appearance' ? '#141413' : 'var(--text-secondary)',
            fontWeight: activeTab === 'appearance' ? 700 : 600,
          }}
        >
          Banner &amp; Avatar
        </button>
      </div>
    </div>
  );

  return (
    <SmartBottomSheet
      isOpen={isOpen}
      onClose={onClose}
      acquireOverlayLock={acquireOverlayLock}
      initialSnap="tall"
      expandOnKeyboard
      eyebrow="Identity"
      title="Edit Profile"
      ariaLabelledBy="edit-profile-sheet-title"
      closeAriaLabel="Close edit profile"
      dragHandleTestId="edit-profile-drag-handle"
      zIndexClassName="z-[140]"
      maxWidthClassName="md:max-w-[500px]"
      subHeader={tabSwitcher}
      onFormSubmit={handleSubmit}
      bodyClassName="px-5 pb-5 pt-1 md:px-6"
      footerClassName="px-5 pt-3 md:px-6 md:pb-5"
      extraOverlayContent={
        <>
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
        </>
      }
      footer={
        <button
          type="submit"
          disabled={isSaving || isUploadingBanner || isUploadingAvatar}
          className="koma-auth-primary-btn inline-flex h-[50px] w-full items-center justify-center gap-2 rounded-full border-none text-[14.5px] font-bold disabled:opacity-60"
        >
          {isSaving ? (
            <>
              <Loader2 size={16} className="koma-spinner" aria-hidden="true" />
              <span>Saving…</span>
            </>
          ) : (
            <span>Save Changes</span>
          )}
        </button>
      }
    >
      {activeTab === 'info' ? (
        <div key="edit-tab-info" className="koma-tab-settle space-y-4">
          {error?.field === 'general' && (
            <p
              role="alert"
              className="rounded-[14px] px-3.5 py-2.5 text-[12.5px] font-medium"
              style={{
                backgroundColor: 'rgba(217, 107, 94, 0.12)',
                color: '#D96B5E',
              }}
            >
              {error.message}
            </p>
          )}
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
              rows={3}
              maxLength={90}
              value={bio}
              onChange={(e) => setBio(e.target.value.slice(0, 90))}
              placeholder="Late-night manga reader & collector."
              className="koma-auth-input w-full resize-none rounded-[20px] px-[18px] py-3 text-[14px] leading-[1.5]"
            />
          </div>
        </div>
      ) : (
        <div key="edit-tab-appearance" className="koma-tab-settle space-y-6">
          {/* Banner Customizer — Isolated aspect frame + clear mb-4 separation */}
          <div>
            <div className="mb-2.5 flex items-center justify-between gap-2">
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

            <div
              className="relative mb-4 aspect-[16/6] w-full overflow-hidden rounded-2xl"
              style={{ backgroundColor: 'var(--bg-subtle)' }}
            >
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
            </div>

            {bannerPresets.length > 0 && (
              <div className="no-scrollbar flex gap-2.5 overflow-x-auto px-1.5 py-2">
                {bannerPresets.map((preset) => {
                  const selected = banner === preset.src;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setBanner(preset.src)}
                      aria-label={`Use ${preset.label} banner`}
                      aria-pressed={selected}
                      className={`relative h-[48px] w-[84px] shrink-0 overflow-hidden rounded-[10px] border-none p-0 transition-transform active:scale-[0.95] ${
                        selected
                          ? 'ring-2 ring-[#C88A55] ring-offset-2 ring-offset-[var(--bg-surface)]'
                          : 'opacity-80 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={preset.src}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                      {selected && (
                        <span
                          className="absolute right-1.5 top-1.5 inline-flex h-[18px] w-[18px] items-center justify-center rounded-full"
                          style={{ backgroundColor: '#C88A55', color: '#141413' }}
                          aria-hidden="true"
                        >
                          <Check size={11} strokeWidth={2.8} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Avatar Customizer — Single selectable circular row */}
          <div>
            <div className="mb-2.5 flex items-center justify-between gap-2">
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

            <div className="no-scrollbar flex items-center gap-3 overflow-x-auto px-1.5 py-2 sm:flex-wrap sm:overflow-visible">
              <button
                type="button"
                onClick={() => setAvatar(undefined)}
                aria-label="Use initials avatar"
                aria-pressed={!avatar}
                className={`relative inline-flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-full border-none text-[14px] font-extrabold transition-transform active:scale-[0.94] ${
                  !avatar
                    ? 'ring-2 ring-[#C88A55] ring-offset-2 ring-offset-[var(--bg-surface)]'
                    : 'opacity-85 hover:opacity-100'
                }`}
                style={{
                  backgroundColor: 'rgba(200, 138, 85, 0.16)',
                  color: '#C88A55',
                }}
              >
                {getUserInitials(name || user.name)}
              </button>

              {customAvatar && (
                <button
                  type="button"
                  onClick={() => setAvatar(customAvatar)}
                  aria-label="Use uploaded photo avatar"
                  aria-pressed={avatar === customAvatar}
                  className={`relative h-[48px] w-[48px] shrink-0 overflow-hidden rounded-full border-none p-0 transition-transform active:scale-[0.94] ${
                    avatar === customAvatar
                      ? 'ring-2 ring-[#C88A55] ring-offset-2 ring-offset-[var(--bg-surface)]'
                      : 'opacity-85 hover:opacity-100'
                  }`}
                >
                  <img
                    src={customAvatar}
                    alt="Uploaded avatar"
                    className="h-full w-full object-cover object-[center_18%]"
                  />
                  {avatar === customAvatar && (
                    <span
                      className="absolute inset-0 flex items-center justify-center bg-black/35"
                      aria-hidden="true"
                    >
                      <Check size={15} strokeWidth={2.6} color="#FFFFFF" />
                    </span>
                  )}
                </button>
              )}

              {avatarPresets.map((preset) => {
                const selected = avatar === preset.src;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setAvatar(preset.src)}
                    aria-label={`Use ${preset.label} avatar`}
                    aria-pressed={selected}
                    className={`relative h-[48px] w-[48px] shrink-0 overflow-hidden rounded-full border-none p-0 transition-transform active:scale-[0.94] ${
                      selected
                        ? 'ring-2 ring-[#C88A55] ring-offset-2 ring-offset-[var(--bg-surface)]'
                        : 'opacity-85 hover:opacity-100'
                    }`}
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
                        <Check size={15} strokeWidth={2.6} color="#FFFFFF" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </SmartBottomSheet>
  );
}
