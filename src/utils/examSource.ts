// Universal Exam Source Resolver, Validator & Capability Engine
//
// Provider detection determines HOW an exam source is rendered inside STANSA's
// SecureExamContainer — NEVER whether security is active.
// STANSA's Security Engine, Timer, Student Session, and Violation Counter remain
// strictly active and provider-agnostic across ALL sources.
//
// Security & Honesty Rules:
// - Strictly allows https: URLs by default (blocks javascript:, data:, file:, blob:, intent:, etc.)
// - Never attempts to bypass X-Frame-Options, Content-Security-Policy, or Same-Origin Policy
// - Never inspects cross-origin iframe DOM
// - Fails safely with an informative screen when a platform disallows embedding

export type ExamSourceType =
  | 'google_forms'
  | 'microsoft_forms'
  | 'web_exam'
  | 'lms'
  | 'custom'
  | 'auto';

export type ResolvedExamProvider =
  | 'google_forms'
  | 'microsoft_forms'
  | 'web_exam'
  | 'lms'
  | 'custom';

export type ExamNavigationPolicy =
  | 'same_exam_origin'
  | 'allowed_external'
  | 'blocked_external';

export interface ExamProviderCapabilities {
  supportsEmbed: boolean;
  supportsReload: boolean;
  supportsNavigationControl: boolean;
  supportsFullscreen: boolean;
}

export interface ResolvedExamSource {
  rawUrl: string;
  embedUrl: string;
  requestedType: ExamSourceType;
  provider: ResolvedExamProvider;
  providerLabel: string;
  renderModeLabel: string;
  examOrigin: string | null;
  capabilities: ExamProviderCapabilities;
  navigationPolicy: ExamNavigationPolicy;
  reloadButtonLabel: string;
}

export type LinkCheckStatus = 'valid' | 'unsupported' | 'invalid';

export interface ExamLinkCheckResult {
  status: LinkCheckStatus;
  title: string;
  message: string;
  provider?: ResolvedExamProvider;
  providerLabel?: string;
  renderModeLabel?: string;
  embedUrl?: string;
  note?: string;
}

export const EXAM_SOURCE_OPTIONS: ReadonlyArray<{
  value: ExamSourceType;
  label: string;
}> = [
  { value: 'auto', label: 'AUTO (Deteksi Otomatis)' },
  { value: 'google_forms', label: 'Google Forms' },
  { value: 'microsoft_forms', label: 'Microsoft Forms' },
  { value: 'web_exam', label: 'Web Exam' },
  { value: 'lms', label: 'LMS' },
  { value: 'custom', label: 'Custom' },
];

export const VALID_EXAM_SOURCE_TYPES: readonly ExamSourceType[] = [
  'auto',
  'google_forms',
  'microsoft_forms',
  'web_exam',
  'lms',
  'custom',
];

const PROVIDER_LABELS: Record<ResolvedExamProvider, string> = {
  google_forms: 'Google Forms',
  microsoft_forms: 'Microsoft Forms',
  web_exam: 'Web Exam',
  lms: 'LMS',
  custom: 'Custom Exam',
};

const MICROSOFT_FORMS_HOSTS = new Set([
  'forms.office.com',
  'forms.office365.com',
  'forms.microsoft.com',
  'forms.cloud.microsoft',
]);

// Hosts widely known to enforce X-Frame-Options: DENY or CSP frame-ancestors 'none'.
// STANSA never bypasses frame security headers; it warns admins and fails safely.
const KNOWN_FRAME_BLOCKED_HOSTS = new Set([
  'google.com',
  'www.google.com',
  'accounts.google.com',
  'mail.google.com',
  'drive.google.com',
  'gemini.google.com',
  'login.microsoftonline.com',
  'login.live.com',
  'account.microsoft.com',
  'github.com',
  'www.github.com',
  'facebook.com',
  'www.facebook.com',
  'instagram.com',
  'www.instagram.com',
  'x.com',
  'twitter.com',
  'whatsapp.com',
  'web.whatsapp.com',
  'chatgpt.com',
  'chat.openai.com',
  'tiktok.com',
  'www.tiktok.com',
]);

export function isExamSourceType(value: unknown): value is ExamSourceType {
  return (
    typeof value === 'string' &&
    VALID_EXAM_SOURCE_TYPES.includes(value as ExamSourceType)
  );
}

export function getExamProviderLabel(provider: ResolvedExamProvider): string {
  return PROVIDER_LABELS[provider] ?? 'Custom Exam';
}

export function isGoogleFormsUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return false;
  }
  const host = parsed.hostname.toLowerCase();
  if (host === 'docs.google.com') {
    return /^\/forms\/.+/.test(parsed.pathname);
  }
  if (host === 'forms.gle') {
    return parsed.pathname.length > 1 && /^\/[A-Za-z0-9_-]+/.test(parsed.pathname);
  }
  return false;
}

export function isMicrosoftFormsUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:') return false;
  const host = parsed.hostname.toLowerCase();
  return MICROSOFT_FORMS_HOSTS.has(host);
}

/**
 * Checks if a URL is strictly valid as a universal exam source URL.
 * Enforces HTTPS allowlist by default and blocks dangerous protocols
 * (javascript:, data:, file:, blob:, intent:, vbscript:, mailto:, etc.).
 */
export function validateExamSourceUrl(
  rawUrl: string,
  options?: { allowLocalHttp?: boolean }
): { valid: boolean; parsed?: URL; error?: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: 'Link ujian wajib diisi.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      error: 'Format URL tidak valid. Gunakan link lengkap diawali https://',
    };
  }

  const protocol = parsed.protocol.toLowerCase();
  if (protocol !== 'https:') {
    const isLocalHost =
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname.endsWith('.local');

    if (options?.allowLocalHttp && protocol === 'http:' && isLocalHost) {
      // Explicitly allowed local HTTP only when caller opts in
    } else if (protocol === 'http:') {
      return {
        valid: false,
        error: 'Link ujian harus menggunakan protokol aman HTTPS (https://).',
      };
    } else {
      return {
        valid: false,
        error: `Protokol tautan tidak diizinkan (${protocol}). Gunakan https://.`,
      };
    }
  }

  const host = parsed.hostname.toLowerCase();
  if (!host || (!host.includes('.') && host !== 'localhost')) {
    return {
      valid: false,
      error: 'Domain link ujian tidak valid. Periksa kembali alamat URL.',
    };
  }

  if (/\s/.test(trimmed)) {
    return {
      valid: false,
      error: 'Link ujian tidak boleh mengandung spasi.',
    };
  }

  return { valid: true, parsed };
}

export function isKnownFrameBlockedUrl(parsed: URL): boolean {
  const host = parsed.hostname.toLowerCase();
  if (KNOWN_FRAME_BLOCKED_HOSTS.has(host)) {
    return true;
  }
  // Google Docs/Sheets/Slides root or non-form paths under docs.google.com
  // often require sign-in or disallow anonymous exam embed unless /forms/
  if (host === 'docs.google.com' && !/^\/forms\/.+/.test(parsed.pathname)) {
    return true;
  }
  // YouTube watch pages block framing (only /embed/ supports framing)
  if (
    (host === 'youtube.com' || host === 'www.youtube.com') &&
    !parsed.pathname.startsWith('/embed/')
  ) {
    return true;
  }
  return false;
}

export function detectExamSourceProvider(
  rawUrl: string,
  requestedType: ExamSourceType = 'auto'
): ResolvedExamProvider {
  if (requestedType !== 'auto') {
    return requestedType;
  }

  if (isGoogleFormsUrl(rawUrl)) {
    return 'google_forms';
  }

  if (isMicrosoftFormsUrl(rawUrl)) {
    return 'microsoft_forms';
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return 'custom';
  }

  const host = parsed.hostname.toLowerCase();
  const path = parsed.pathname.toLowerCase();

  if (
    host.startsWith('lms.') ||
    host.startsWith('elearning.') ||
    host.startsWith('moodle.') ||
    host.includes('.lms.') ||
    path.includes('/mod/quiz') ||
    path.includes('/lms/') ||
    path.startsWith('/quiz/')
  ) {
    return 'lms';
  }

  if (
    host.startsWith('ujian.') ||
    host.startsWith('exam.') ||
    host.startsWith('cbt.') ||
    host.endsWith('.sch.id') ||
    host.endsWith('.ac.id') ||
    path.includes('/ujian') ||
    path.includes('/cbt') ||
    path.includes('/exam')
  ) {
    return 'web_exam';
  }

  return 'custom';
}

export function resolveProviderEmbedUrl(
  rawUrl: string,
  provider: ResolvedExamProvider
): string {
  const trimmed = rawUrl.trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return trimmed;
  }

  if (provider === 'google_forms') {
    if (
      parsed.hostname.toLowerCase() === 'docs.google.com' &&
      /\/forms\/.+\/viewform\/?$/.test(parsed.pathname)
    ) {
      if (!parsed.searchParams.has('embedded')) {
        parsed.searchParams.set('embedded', 'true');
      }
      return parsed.toString();
    }
    return parsed.toString();
  }

  if (provider === 'microsoft_forms') {
    const host = parsed.hostname.toLowerCase();
    if (
      MICROSOFT_FORMS_HOSTS.has(host) &&
      /\/pages\/responsepage\.aspx$/i.test(parsed.pathname) &&
      !parsed.searchParams.has('embed')
    ) {
      parsed.searchParams.set('embed', 'true');
      return parsed.toString();
    }
    return parsed.toString();
  }

  return parsed.toString();
}

export function getProviderCapabilities(
  parsed: URL,
  provider: ResolvedExamProvider
): ExamProviderCapabilities {
  const blocked = isKnownFrameBlockedUrl(parsed);

  if (blocked) {
    return {
      supportsEmbed: false,
      supportsReload: false,
      supportsNavigationControl: false,
      supportsFullscreen: true,
    };
  }

  if (provider === 'google_forms' || provider === 'microsoft_forms') {
    return {
      supportsEmbed: true,
      supportsReload: true,
      supportsNavigationControl: true,
      supportsFullscreen: true,
    };
  }

  return {
    supportsEmbed: true,
    supportsReload: true,
    supportsNavigationControl: true,
    supportsFullscreen: true,
  };
}

export function resolveExamSourceFromUrl(
  rawUrl: string,
  requestedType: ExamSourceType = 'auto'
): ResolvedExamSource {
  const trimmed = rawUrl.trim();
  const provider = detectExamSourceProvider(trimmed, requestedType);
  const providerLabel = getExamProviderLabel(provider);
  const renderModeLabel =
    provider === 'google_forms' || provider === 'microsoft_forms'
      ? 'Secure Embed'
      : 'Secure Web Container';

  let parsed: URL | null = null;
  try {
    parsed = new URL(trimmed);
  } catch {
    parsed = null;
  }

  const capabilities: ExamProviderCapabilities = parsed
    ? getProviderCapabilities(parsed, provider)
    : {
        supportsEmbed: false,
        supportsReload: false,
        supportsNavigationControl: false,
        supportsFullscreen: true,
      };

  const embedUrl = resolveProviderEmbedUrl(trimmed, provider);

  return {
    rawUrl: trimmed,
    embedUrl,
    requestedType,
    provider,
    providerLabel,
    renderModeLabel,
    examOrigin: parsed ? parsed.origin : null,
    capabilities,
    navigationPolicy: 'same_exam_origin',
    reloadButtonLabel:
      provider === 'google_forms' ? 'MUAT ULANG FORM' : 'MUAT ULANG UJIAN',
  };
}

/**
 * Admin "CEK LINK" pre-save check.
 * Validates URL safety, identifies provider and render mode, and flags
 * known non-embeddable platforms honestly without attempting any bypass.
 */
export function checkExamLink(
  rawUrl: string,
  requestedType: ExamSourceType = 'auto'
): ExamLinkCheckResult {
  const urlValidation = validateExamSourceUrl(rawUrl);
  if (!urlValidation.valid || !urlValidation.parsed) {
    return {
      status: 'invalid',
      title: 'LINK TIDAK VALID',
      message: urlValidation.error ?? 'Link ujian tidak valid.',
    };
  }

  // If admin explicitly chose Google Forms or Microsoft Forms, check domain match clearly
  if (requestedType === 'google_forms' && !isGoogleFormsUrl(rawUrl)) {
    return {
      status: 'invalid',
      title: 'LINK TIDAK VALID',
      message:
        'Link tidak dikenali sebagai Google Forms. Pilih jenis sumber AUTO / Web Exam / Custom jika menggunakan platform lain.',
    };
  }

  if (requestedType === 'microsoft_forms' && !isMicrosoftFormsUrl(rawUrl)) {
    return {
      status: 'invalid',
      title: 'LINK TIDAK VALID',
      message:
        'Link tidak dikenali sebagai Microsoft Forms (forms.office.com / forms.cloud.microsoft).',
    };
  }

  const resolved = resolveExamSourceFromUrl(rawUrl, requestedType);

  if (!resolved.capabilities.supportsEmbed) {
    return {
      status: 'unsupported',
      title: 'LINK VALID, TETAPI TIDAK MENDUKUNG EMBED',
      message:
        'Platform tidak mengizinkan ditampilkan di dalam AGS-EXAM-BRO System (X-Frame-Options / CSP). Gunakan sumber ujian yang mendukung Secure Embed atau WebView.',
      provider: resolved.provider,
      providerLabel: resolved.providerLabel,
      renderModeLabel: resolved.renderModeLabel,
    };
  }

  const providerNote =
    resolved.provider === 'google_forms'
      ? 'Pastikan Google Form tidak mewajibkan login Google / upload file agar siswa langsung mengerjakan soal.'
      : resolved.provider === 'microsoft_forms'
        ? 'Pastikan Microsoft Forms disetel untuk dapat diisi tanpa wajib keluar halaman (mode embed).'
        : 'Pastikan server ujian mengizinkan tampilan iframe (tanpa X-Frame-Options: DENY). Security Engine AGS-Bro System Secure tetap aktif penuh.';

  return {
    status: 'valid',
    title: 'LINK VALID',
    message: `Sumber: ${resolved.providerLabel} · Mode: ${resolved.renderModeLabel}`,
    provider: resolved.provider,
    providerLabel: resolved.providerLabel,
    renderModeLabel: resolved.renderModeLabel,
    embedUrl: resolved.embedUrl,
    note: providerNote,
  };
}
