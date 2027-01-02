import type { ThemeMode } from '../types/manga';

export type AuthProvider = 'email' | 'google';

export interface KomaUser {
  id: string;
  name: string;
  username: string;
  email: string;
  avatar?: string;
  banner?: string;
  bio: string;
  provider: AuthProvider;
  joinedAt: string;
  theme?: ThemeMode;
}

export interface StoredAccount extends KomaUser {
  passwordHash: string;
}

export interface GoogleDemoAccount {
  name: string;
  email: string;
  initials: string;
  subtitle: string;
}

export interface PasswordStrengthInfo {
  score: 1 | 2 | 3;
  label: 'Weak' | 'Good' | 'Strong';
}

export type AuthOperationResult =
  | {
      ok: true;
      user: KomaUser;
      nextAccounts: StoredAccount[];
      isNewAccount: boolean;
    }
  | {
      ok: false;
      field: 'name' | 'email' | 'password' | 'general';
      error: string;
      duplicateEmail?: boolean;
    };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Deterministic salted hash helper for account credentials.
 * Keeps credential checks pure across browser and Node unit tests.
 */
export function hashPassword(password: string, salt = 'koma.v1'): string {
  const input = `${salt}:${password}`;
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const part1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `kh1_${part1}${part2}`;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function validateEmail(email: string): boolean {
  return EMAIL_RE.test(normalizeEmail(email));
}

export function generateUsername(fullName: string): string {
  const cleaned = fullName
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '');
  if (!cleaned) {
    return 'komareader';
  }
  return cleaned.slice(0, 24) || 'komareader';
}

export function getFirstName(fullName: string): string {
  const trimmed = fullName.trim();
  if (!trimmed) return 'Reader';
  return trimmed.split(/\s+/)[0] || 'Reader';
}

export function getUserInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'K';
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getPasswordStrength(password: string): PasswordStrengthInfo {
  const length = password.length;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);
  const variety = [hasUpper, hasLower, hasNumber, hasSymbol].filter(Boolean).length;

  if (length >= 10 && variety >= 3) {
    return { score: 3, label: 'Strong' };
  }
  if (length >= 8 && variety >= 2) {
    return { score: 2, label: 'Good' };
  }
  if (length >= 6 && variety >= 3) {
    return { score: 2, label: 'Good' };
  }
  return { score: 1, label: 'Weak' };
}

export function toPublicUser(account: StoredAccount): KomaUser {
  const { passwordHash: _passwordHash, ...publicUser } = account;
  return publicUser;
}

export const DEFAULT_USER_BIO = 'Late-night manga reader & collector.';

function isValidUserShape(value: unknown): value is KomaUser {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.name === 'string' &&
    typeof candidate.username === 'string' &&
    typeof candidate.email === 'string' &&
    (candidate.provider === 'email' || candidate.provider === 'google') &&
    typeof candidate.joinedAt === 'string'
  );
}

export function parseStoredAccounts(raw: string | null): StoredAccount[] | null {
  if (raw === null) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is StoredAccount =>
          isValidUserShape(item) &&
          typeof (item as unknown as Record<string, unknown>).passwordHash === 'string'
      )
      .map((item) => ({
        id: item.id,
        name: item.name.trim(),
        username: item.username.trim(),
        email: normalizeEmail(item.email),
        avatar: typeof item.avatar === 'string' && item.avatar ? item.avatar : undefined,
        banner: typeof item.banner === 'string' && item.banner ? item.banner : undefined,
        bio: typeof item.bio === 'string' ? item.bio : '',
        provider: item.provider,
        joinedAt: item.joinedAt,
        theme: item.theme === 'light' || item.theme === 'dark' ? item.theme : undefined,
        passwordHash: item.passwordHash,
      }));
  } catch {
    return [];
  }
}

export function parseActiveUser(raw: string | null): KomaUser | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!isValidUserShape(parsed)) return null;
    return {
      id: parsed.id,
      name: parsed.name.trim(),
      username: parsed.username.trim(),
      email: normalizeEmail(parsed.email),
      avatar: typeof parsed.avatar === 'string' && parsed.avatar ? parsed.avatar : undefined,
      banner: typeof parsed.banner === 'string' && parsed.banner ? parsed.banner : undefined,
      bio: typeof parsed.bio === 'string' ? parsed.bio : '',
      provider: parsed.provider,
      joinedAt: parsed.joinedAt,
      theme: parsed.theme === 'light' || parsed.theme === 'dark' ? parsed.theme : undefined,
    };
  } catch {
    return null;
  }
}

export function buildUniqueUsername(
  fullName: string,
  accounts: ReadonlyArray<Pick<KomaUser, 'username'>>
): string {
  const base = generateUsername(fullName);
  const taken = new Set(accounts.map((acc) => acc.username.toLowerCase()));
  if (!taken.has(base)) return base;
  let suffix = 2;
  const candidate = (num: number) => {
    const suffixText = String(num);
    const maxBase = Math.max(1, 24 - suffixText.length);
    return `${base.slice(0, maxBase)}${suffixText}`;
  };
  while (taken.has(candidate(suffix))) {
    suffix += 1;
  }
  return candidate(suffix);
}

export function registerAccount(
  accounts: StoredAccount[],
  input: { name: string; email: string; password: string; theme?: ThemeMode },
  nowIso = new Date().toISOString(),
  idOverride?: string
): AuthOperationResult {
  const name = input.name.trim();
  const email = normalizeEmail(input.email);
  const password = input.password;

  if (name.length < 2) {
    return {
      ok: false,
      field: 'name',
      error: 'Please enter your full name (at least 2 characters).',
    };
  }

  if (!validateEmail(email)) {
    return {
      ok: false,
      field: 'email',
      error: 'Please enter a valid email address.',
    };
  }

  if (password.length < 6) {
    return {
      ok: false,
      field: 'password',
      error: 'Password must be at least 6 characters.',
    };
  }

  const existing = accounts.find((acc) => normalizeEmail(acc.email) === email);
  if (existing) {
    return {
      ok: false,
      field: 'email',
      error: 'An account with this email already exists.',
      duplicateEmail: true,
    };
  }

  const username = buildUniqueUsername(name, accounts);
  const newAccount: StoredAccount = {
    id: idOverride ?? `usr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name,
    username,
    email,
    bio: 'Building a quiet personal manga archive on Koma.',
    provider: 'email',
    joinedAt: nowIso,
    ...(input.theme ? { theme: input.theme } : {}),
    passwordHash: hashPassword(password, email),
  };

  return {
    ok: true,
    user: toPublicUser(newAccount),
    nextAccounts: [newAccount, ...accounts],
    isNewAccount: true,
  };
}

export function authenticateAccount(
  accounts: StoredAccount[],
  input: { email: string; password: string }
): AuthOperationResult {
  const email = normalizeEmail(input.email);
  const password = input.password;

  if (!validateEmail(email)) {
    return {
      ok: false,
      field: 'email',
      error: 'Please enter a valid email address.',
    };
  }

  if (!password) {
    return {
      ok: false,
      field: 'password',
      error: 'Please enter your password.',
    };
  }

  const match = accounts.find((acc) => normalizeEmail(acc.email) === email);
  if (!match) {
    return {
      ok: false,
      field: 'general',
      error: 'No account found for that email. Try Sign Up or demo@koma.app.',
    };
  }

  if (match.provider === 'google' && !match.passwordHash) {
    return {
      ok: false,
      field: 'general',
      error: 'This account uses Google Sign-In. Please continue with Google.',
    };
  }

  const candidateHash = hashPassword(password, email);
  if (match.passwordHash !== candidateHash) {
    return {
      ok: false,
      field: 'password',
      error: 'Incorrect password. Please try again or reset it below.',
    };
  }

  return {
    ok: true,
    user: toPublicUser(match),
    nextAccounts: accounts,
    isNewAccount: false,
  };
}

export function deriveNameFromEmail(email: string): string {
  const local = normalizeEmail(email).split('@')[0] || 'Reader';
  const words = local
    .replace(/[._-]+/g, ' ')
    .replace(/\d+/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'Koma Reader';
  return words
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export function signInWithGoogleAccount(
  accounts: StoredAccount[],
  input: { name?: string; email: string; theme?: ThemeMode },
  nowIso = new Date().toISOString(),
  idOverride?: string
): AuthOperationResult {
  const email = normalizeEmail(input.email);
  if (!validateEmail(email)) {
    return {
      ok: false,
      field: 'email',
      error: 'Please enter a valid Google email address.',
    };
  }

  const existing = accounts.find((acc) => normalizeEmail(acc.email) === email);
  if (existing) {
    const updated: StoredAccount = {
      ...existing,
      provider: 'google',
    };
    const nextAccounts = accounts.map((acc) =>
      acc.id === existing.id ? updated : acc
    );
    return {
      ok: true,
      user: toPublicUser(updated),
      nextAccounts,
      isNewAccount: false,
    };
  }

  const resolvedName = input.name?.trim() || deriveNameFromEmail(email);
  const newAccount: StoredAccount = {
    id: idOverride ?? `usr_g_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: resolvedName,
    username: buildUniqueUsername(resolvedName, accounts),
    email,
    bio: 'Building a quiet personal manga archive on Koma.',
    provider: 'google',
    joinedAt: nowIso,
    ...(input.theme ? { theme: input.theme } : {}),
    passwordHash: '',
  };

  return {
    ok: true,
    user: toPublicUser(newAccount),
    nextAccounts: [newAccount, ...accounts],
    isNewAccount: true,
  };
}

export function sanitizeUsernameInput(raw: string): string {
  return raw
    .replace(/^@+/, '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 24);
}

export interface UpdateProfilePatch {
  name?: string;
  username?: string;
  bio?: string;
  avatar?: string;
  banner?: string;
  theme?: ThemeMode;
}

export function updateUserAccount(
  accounts: StoredAccount[],
  currentUser: KomaUser,
  patch: UpdateProfilePatch
):
  | { ok: true; user: KomaUser; nextAccounts: StoredAccount[] }
  | { ok: false; field: 'name' | 'username'; error: string } {
  const cleanName = patch.name !== undefined ? patch.name.trim() : currentUser.name;
  if (cleanName.length < 2) {
    return {
      ok: false,
      field: 'name',
      error: 'Display name must be at least 2 characters.',
    };
  }

  const cleanUsername =
    patch.username !== undefined
      ? sanitizeUsernameInput(patch.username)
      : sanitizeUsernameInput(currentUser.username) || 'komareader';
  if (cleanUsername.length < 2) {
    return {
      ok: false,
      field: 'username',
      error: 'Username must be at least 2 characters.',
    };
  }

  const takenByOther = accounts.some(
    (acc) =>
      acc.id !== currentUser.id &&
      acc.username.toLowerCase() === cleanUsername.toLowerCase()
  );
  if (takenByOther) {
    return {
      ok: false,
      field: 'username',
      error: 'That username is already taken.',
    };
  }

  const cleanBio =
    patch.bio !== undefined ? patch.bio.trim().slice(0, 90) : currentUser.bio;
  const nextAvatar =
    patch.avatar !== undefined ? patch.avatar || undefined : currentUser.avatar;
  const nextBanner =
    patch.banner !== undefined ? patch.banner || undefined : currentUser.banner;
  const nextTheme = patch.theme !== undefined ? patch.theme : currentUser.theme;

  const updatedUser: KomaUser = {
    ...currentUser,
    name: cleanName,
    username: cleanUsername,
    bio: cleanBio,
    avatar: nextAvatar,
    banner: nextBanner,
    ...(nextTheme ? { theme: nextTheme } : {}),
  };

  let foundInAccounts = false;
  const nextAccounts = accounts.map((acc) => {
    if (acc.id !== currentUser.id) return acc;
    foundInAccounts = true;
    return {
      ...acc,
      ...updatedUser,
    };
  });

  if (!foundInAccounts) {
    nextAccounts.unshift({
      ...updatedUser,
      passwordHash: '',
    });
  }

  return { ok: true, user: updatedUser, nextAccounts };
}

export function formatJoinedDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return 'Recently';
  }
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
  });
}

export function getJoinedYear(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return '2026';
  }
  return String(parsed.getFullYear());
}
