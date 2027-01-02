type RuntimeEnvRecord = Record<string, string | undefined>;

export function readRuntimeEnv(): RuntimeEnvRecord {
  const meta = import.meta as unknown as { env?: RuntimeEnvRecord };
  if (meta && meta.env) {
    return meta.env;
  }
  if (typeof process !== 'undefined' && process.env) {
    return process.env;
  }
  return {};
}

export function normalizeApiBaseUrl(raw?: string): string {
  return (raw ?? '').trim().replace(/\/+$/, '');
}

export function resolveUseDemoData(
  rawUseDemo?: string,
  rawLegacyMode?: string
): boolean {
  const legacy = (rawLegacyMode ?? '').trim().toLowerCase();
  if (legacy === 'api') {
    return false;
  }
  const flag = (rawUseDemo ?? '').trim().toLowerCase();
  if (flag === 'false' || flag === '0' || flag === 'no') {
    return false;
  }
  return true;
}

const runtimeEnv = readRuntimeEnv();

export const API_BASE_URL: string = normalizeApiBaseUrl(
  runtimeEnv.VITE_API_BASE_URL
);

export const USE_DEMO_DATA: boolean = resolveUseDemoData(
  runtimeEnv.VITE_USE_DEMO_DATA,
  runtimeEnv.VITE_DATA_MODE
);

export const APK_DOWNLOAD_URL: string = (
  runtimeEnv.VITE_APK_DOWNLOAD_URL ?? ''
).trim();
