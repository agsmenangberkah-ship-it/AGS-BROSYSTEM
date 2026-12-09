import {
  checkExamLink,
  isExamSourceType,
  resolveExamSourceFromUrl,
  validateExamSourceUrl,
  type ExamSourceType,
  type ResolvedExamSource,
} from './examSource';
import {
  EDUCATION_STAGES,
  MAX_ROMBEL_COUNT,
  MIN_ROMBEL_COUNT,
  formatExamLevelLabel,
  generateSmkClasses,
  generateStandardClasses,
  generateUniversalClasses,
  getEducationStage,
  getLevelsForStage,
  isKnownEducationStage,
  isValidGradeLevel,
  isValidRombelCount,
  normalizeMajorName,
  stageSupportsMajors,
  type EducationStageDefinition,
  type EducationStageId,
  type LegacyGradeLevel,
  type SmkMajorConfig,
} from './educationHierarchy';

export type {
  EducationStageDefinition,
  EducationStageId,
  ExamSourceType,
  LegacyGradeLevel,
  ResolvedExamSource,
  SmkMajorConfig,
};
export {
  EDUCATION_STAGES,
  MAX_ROMBEL_COUNT,
  MIN_ROMBEL_COUNT,
  formatExamLevelLabel,
  generateSmkClasses,
  generateStandardClasses,
  generateUniversalClasses,
  getEducationStage,
  getLevelsForStage,
  isKnownEducationStage,
  isValidGradeLevel,
  isValidRombelCount,
  stageSupportsMajors,
};

export type GradeLevel =
  | LegacyGradeLevel
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '10'
  | '11'
  | '12'
  | (string & {});

export type ViolationAction = 'warn' | 'lock' | 'terminate';

export interface SecurityConfig {
  fullscreen: boolean;
  blockCopy: boolean;
  blockPaste: boolean;
  blockCut: boolean;
  blockContextMenu: boolean;
  blockSelection: boolean;
  detectTabSwitch: boolean;
  detectFullscreenExit: boolean;
  timer: boolean;
  ultraSensitiveMode: boolean;
  detectExternalOverlay: boolean;
}

export interface GlobalSecurityPolicy extends SecurityConfig {
  detectVisibilityChange: boolean;
  detectFocusLoss: boolean;
  preventPrint: boolean;
  detectDevTools: boolean;
}

export type EffectiveSecurityConfig = GlobalSecurityPolicy;

export interface ExamConfig {
  examId: string;
  examName: string;
  /** Optional universal education stage (SD, SMP, SMA, SMK, etc.). Omitted in legacy links. */
  educationStage?: EducationStageId;
  level: GradeLevel;
  classes: string[];
  /** Optional rombel count metadata for non-SMK stages */
  rombelCount?: number;
  /** Optional manual Kompetensi Keahlian metadata for SMK */
  majors?: SmkMajorConfig[];
  /** Universal exam source URL (preferred for newly created exam links) */
  examUrl?: string;
  /** Legacy Google Form URL field kept for 100% backward compatibility with old links */
  googleFormUrl: string;
  /** Universal exam source type ('auto' by default) */
  examSourceType?: ExamSourceType;
  durationMinutes: number;
  security: SecurityConfig;
  maxViolations: number;
  violationAction: ViolationAction;
}

export interface ExamFormInput {
  examName: string;
  educationStage?: EducationStageId | '';
  level: GradeLevel | '';
  classes: string[];
  rombelCount?: number;
  majors?: SmkMajorConfig[];
  examUrl?: string;
  googleFormUrl: string;
  examSourceType?: ExamSourceType;
  durationMinutes: number;
  security: SecurityConfig;
  maxViolations: number;
  violationAction: ViolationAction;
}

export interface ValidationErrors {
  examName?: string;
  educationStage?: string;
  level?: string;
  rombelCount?: string;
  majors?: string;
  classes?: string;
  examUrl?: string;
  googleFormUrl?: string;
  durationMinutes?: string;
  maxViolations?: string;
}

/**
 * Resolves the active exam URL with full backward compatibility:
 * new links use `examUrl`, while legacy distributed links fall back to `googleFormUrl`.
 */
export function getEffectiveExamUrl(
  config: Pick<ExamConfig, 'examUrl' | 'googleFormUrl'>
): string {
  const universal =
    typeof config.examUrl === 'string' ? config.examUrl.trim() : '';
  if (universal) return universal;
  return typeof config.googleFormUrl === 'string'
    ? config.googleFormUrl.trim()
    : '';
}

export function resolveExamSource(
  config: Pick<ExamConfig, 'examUrl' | 'googleFormUrl' | 'examSourceType'>
): ResolvedExamSource {
  const url = getEffectiveExamUrl(config);
  const requestedType: ExamSourceType = isExamSourceType(config.examSourceType)
    ? config.examSourceType
    : 'auto';
  return resolveExamSourceFromUrl(url, requestedType);
}

export const BRAND_LOGO_CONFIG = {
  /**
   * Ganti path logo di bawah ini saat file logo resmi AGS tersedia
   * (contoh: '/assets/logo-ags.png').
   * Kosongkan ('') untuk menampilkan placeholder teks "LOGO AGS".
   */
  src: '/assets/aistudio/logo_6ee8380e.JPG',
  alt: 'LOGO AGS',
  placeholderLabel: 'LOGO AGS',
} as const;

export const SCHOOL_INFO = {
  schoolName: 'AGS-Bro System Secure',
  schoolNameTitle: 'AGS-Bro System Secure',
  location: '',
  appName: 'AGS-EXAM-BRO System',
  subtitle: 'AGS-Bro System Secure',
  gatewayTagline: 'Secure Examination Gateway',
  logoUrl: BRAND_LOGO_CONFIG.src,
  logoAlt: BRAND_LOGO_CONFIG.alt,
  logoPlaceholder: BRAND_LOGO_CONFIG.placeholderLabel,
} as const;

export const GRADE_LEVELS: readonly LegacyGradeLevel[] = ['VII', 'VIII', 'IX'];

export const CLASSES_BY_LEVEL: Record<LegacyGradeLevel, readonly string[]> = {
  VII: [
    'VII A',
    'VII B',
    'VII C',
    'VII D',
    'VII E',
    'VII F',
    'VII G',
    'VII H',
    'VII I',
    'VII J',
    'VII K',
  ],
  VIII: [
    'VIII A',
    'VIII B',
    'VIII C',
    'VIII D',
    'VIII E',
    'VIII F',
    'VIII G',
    'VIII H',
    'VIII I',
    'VIII J',
    'VIII K',
  ],
  IX: [
    'IX A',
    'IX B',
    'IX C',
    'IX D',
    'IX E',
    'IX F',
    'IX G',
    'IX H',
    'IX I',
    'IX J',
    'IX K',
  ],
};

export const DEFAULT_SECURITY_CONFIG: SecurityConfig = {
  fullscreen: true,
  blockCopy: true,
  blockPaste: true,
  blockCut: true,
  blockContextMenu: true,
  blockSelection: true,
  detectTabSwitch: true,
  detectFullscreenExit: true,
  timer: true,
  ultraSensitiveMode: true,
  detectExternalOverlay: true,
};

/**
 * Global runtime security baseline applied to ALL exam sessions
 * (both legacy/old exam links and newly generated exam links)
 * so existing distributed links automatically inherit the latest
 * Security Engine protections without regenerating URLs or tokens.
 */
export const GLOBAL_SECURITY_POLICY: Readonly<GlobalSecurityPolicy> = {
  fullscreen: true,
  blockCopy: true,
  blockPaste: true,
  blockCut: true,
  blockContextMenu: true,
  blockSelection: true,
  detectTabSwitch: true,
  detectFullscreenExit: true,
  timer: true,
  ultraSensitiveMode: true,
  detectExternalOverlay: true,
  detectVisibilityChange: true,
  detectFocusLoss: true,
  preventPrint: true,
  detectDevTools: true,
};

/**
 * Merges a decoded exam link's security configuration with the current
 * Global Security Policy at runtime:
 *   EXISTING EXAM CONFIG + CURRENT GLOBAL SECURITY POLICY = EFFECTIVE SECURITY CONFIG
 */
export function resolveEffectiveSecurityConfig(
  examSecurity?: Partial<SecurityConfig> | null,
  globalPolicy: Readonly<GlobalSecurityPolicy> = GLOBAL_SECURITY_POLICY
): EffectiveSecurityConfig {
  return {
    fullscreen: Boolean(examSecurity?.fullscreen || globalPolicy.fullscreen),
    blockCopy: Boolean(examSecurity?.blockCopy || globalPolicy.blockCopy),
    blockPaste: Boolean(examSecurity?.blockPaste || globalPolicy.blockPaste),
    blockCut: Boolean(examSecurity?.blockCut || globalPolicy.blockCut),
    blockContextMenu: Boolean(
      examSecurity?.blockContextMenu || globalPolicy.blockContextMenu
    ),
    blockSelection: Boolean(
      examSecurity?.blockSelection || globalPolicy.blockSelection
    ),
    detectTabSwitch: Boolean(
      examSecurity?.detectTabSwitch || globalPolicy.detectTabSwitch
    ),
    detectFullscreenExit: Boolean(
      examSecurity?.detectFullscreenExit || globalPolicy.detectFullscreenExit
    ),
    timer:
      typeof examSecurity?.timer === 'boolean'
        ? examSecurity.timer
        : globalPolicy.timer,
    ultraSensitiveMode: Boolean(
      examSecurity?.ultraSensitiveMode || globalPolicy.ultraSensitiveMode
    ),
    detectExternalOverlay: Boolean(
      examSecurity?.detectExternalOverlay || globalPolicy.detectExternalOverlay
    ),
    detectVisibilityChange: globalPolicy.detectVisibilityChange,
    detectFocusLoss: globalPolicy.detectFocusLoss,
    preventPrint: globalPolicy.preventPrint,
    detectDevTools: globalPolicy.detectDevTools,
  };
}

export interface SecurityOptionMeta {
  key: keyof SecurityConfig;
  label: string;
}

export const SECURITY_OPTIONS: readonly SecurityOptionMeta[] = [
  { key: 'fullscreen', label: 'Fullscreen' },
  { key: 'blockCopy', label: 'Blok Copy' },
  { key: 'blockPaste', label: 'Blok Paste' },
  { key: 'blockCut', label: 'Blok Cut' },
  { key: 'blockContextMenu', label: 'Blok Klik Kanan' },
  { key: 'blockSelection', label: 'Blok Text Selection' },
  { key: 'detectTabSwitch', label: 'Deteksi Pindah Tab' },
  { key: 'detectFullscreenExit', label: 'Deteksi Keluar Fullscreen' },
  { key: 'timer', label: 'Timer' },
  { key: 'ultraSensitiveMode', label: 'Ultra Sensitive Mode' },
  { key: 'detectExternalOverlay', label: 'External Overlay Detection' },
];

export const VIOLATION_ACTION_OPTIONS: ReadonlyArray<{
  value: ViolationAction;
  label: string;
}> = [
  { value: 'warn', label: 'Peringatan saja' },
  { value: 'lock', label: 'Kunci ujian' },
  { value: 'terminate', label: 'Akhiri ujian' },
];

export function getViolationActionLabel(action: ViolationAction): string {
  const found = VIOLATION_ACTION_OPTIONS.find((item) => item.value === action);
  return found ? found.label : 'Kunci ujian';
}

export function isValidGoogleFormUrl(rawUrl: string): boolean {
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
  const pathname = parsed.pathname;

  if (host === 'docs.google.com') {
    return /^\/forms\/.+/.test(pathname);
  }

  if (host === 'forms.gle') {
    return pathname.length > 1 && /^\/[A-Za-z0-9_-]+/.test(pathname);
  }

  return false;
}

export function validateExamForm(input: ExamFormInput): ValidationErrors {
  const errors: ValidationErrors = {};

  if (!input.examName.trim()) {
    errors.examName = 'Nama ujian wajib diisi.';
  }

  const hasStageField = input.educationStage !== undefined;
  const stageId = typeof input.educationStage === 'string' ? input.educationStage.trim() : '';

  if (hasStageField) {
    if (!stageId || !isKnownEducationStage(stageId)) {
      errors.educationStage = 'Silakan pilih jenjang.';
    }
  }

  if (!input.level || !isValidGradeLevel(input.level, hasStageField ? stageId : undefined)) {
    errors.level = 'Silakan pilih tingkat.';
  }

  if (hasStageField && stageId && isKnownEducationStage(stageId)) {
    if (stageSupportsMajors(stageId)) {
      const majors = input.majors ?? [];
      if (majors.length === 0) {
        errors.majors = 'Tambahkan minimal satu kompetensi keahlian.';
      } else if (
        majors.some(
          (major) =>
            !normalizeMajorName(major.name) ||
            !isValidRombelCount(major.rombelCount)
        )
      ) {
        errors.majors = `Pastikan nama kompetensi keahlian diisi dan jumlah rombel antara ${MIN_ROMBEL_COUNT}–${MAX_ROMBEL_COUNT}.`;
      }
    } else if (input.rombelCount !== undefined && !isValidRombelCount(input.rombelCount)) {
      errors.rombelCount = `Jumlah rombel harus antara ${MIN_ROMBEL_COUNT} sampai ${MAX_ROMBEL_COUNT} (A–Z).`;
    }
  }

  if (!input.classes || input.classes.length === 0) {
    errors.classes = 'Pilih minimal satu kelas.';
  }

  const isUniversalMode =
    input.examUrl !== undefined || input.examSourceType !== undefined;
  const trimmedUrl = (input.examUrl ?? input.googleFormUrl ?? '').trim();

  if (!isUniversalMode) {
    if (!trimmedUrl) {
      errors.googleFormUrl = 'Link Google Form wajib diisi.';
    } else if (!isValidGoogleFormUrl(trimmedUrl)) {
      errors.googleFormUrl =
        'Link tidak dikenali sebagai Google Form. Silakan periksa kembali.';
    }
  } else {
    const requestedType: ExamSourceType = isExamSourceType(input.examSourceType)
      ? input.examSourceType
      : 'auto';
    if (!trimmedUrl) {
      errors.examUrl = 'Link ujian wajib diisi.';
      errors.googleFormUrl = errors.examUrl;
    } else {
      const linkCheck = checkExamLink(trimmedUrl, requestedType);
      if (linkCheck.status === 'invalid') {
        errors.examUrl = linkCheck.message;
        errors.googleFormUrl = linkCheck.message;
      } else if (linkCheck.status === 'unsupported') {
        errors.examUrl = linkCheck.message;
        errors.googleFormUrl = linkCheck.message;
      }
    }
  }

  if (!Number.isFinite(input.durationMinutes) || input.durationMinutes < 5) {
    errors.durationMinutes = 'Durasi minimal 5 menit.';
  } else if (input.durationMinutes > 300) {
    errors.durationMinutes = 'Durasi maksimal 300 menit.';
  }

  if (!Number.isFinite(input.maxViolations) || input.maxViolations < 1) {
    errors.maxViolations = 'Maksimal pelanggaran minimal 1.';
  } else if (input.maxViolations > 20) {
    errors.maxViolations = 'Maksimal pelanggaran maksimal 20.';
  }

  return errors;
}

export function generateExamId(): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const length = 10;
  let token = '';

  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.getRandomValues) {
    const bytes = new Uint8Array(length);
    globalThis.crypto.getRandomValues(bytes);
    for (let i = 0; i < length; i++) {
      token += alphabet[bytes[i] % alphabet.length];
    }
  } else {
    for (let i = 0; i < length; i++) {
      token += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
  }

  return `ags-${token}`;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function encodeExamConfig(config: ExamConfig): string {
  const json = JSON.stringify(config);
  const bytes = new TextEncoder().encode(json);
  const base64 = bytesToBase64(bytes);
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function decodeExamConfig(encoded: string): ExamConfig | null {
  if (!encoded || typeof encoded !== 'string') return null;

  try {
    const trimmed = decodeURIComponent(encoded.trim());
    if (!/^[A-Za-z0-9_-]+$/.test(trimmed)) return null;

    let base64 = trimmed.replace(/-/g, '+').replace(/_/g, '/');
    const padLength = (4 - (base64.length % 4)) % 4;
    base64 += '='.repeat(padLength);

    const bytes = base64ToBytes(base64);
    const json = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    const parsed: unknown = JSON.parse(json);

    if (!isPlainObject(parsed)) return null;

    const {
      examId,
      examName,
      educationStage,
      level,
      classes,
      rombelCount,
      majors,
      examUrl,
      googleFormUrl,
      examSourceType,
      durationMinutes,
      security,
      maxViolations,
      violationAction,
    } = parsed;

    const rawExamUrl =
      typeof examUrl === 'string' && examUrl.trim().length > 0
        ? examUrl.trim()
        : typeof googleFormUrl === 'string'
          ? googleFormUrl.trim()
          : '';

    const hasValidUrl =
      rawExamUrl.length > 0 &&
      (isValidGoogleFormUrl(rawExamUrl) ||
        validateExamSourceUrl(rawExamUrl).valid);

    const parsedStage =
      typeof educationStage === 'string' && educationStage.trim().length > 0
        ? educationStage.trim()
        : undefined;

    if (parsedStage && !isKnownEducationStage(parsedStage)) {
      return null;
    }

    if (
      typeof examId !== 'string' ||
      !examId.trim() ||
      typeof examName !== 'string' ||
      !examName.trim() ||
      typeof level !== 'string' ||
      !isValidGradeLevel(level, parsedStage) ||
      !Array.isArray(classes) ||
      classes.length === 0 ||
      !classes.every((c) => typeof c === 'string' && c.trim().length > 0) ||
      !hasValidUrl ||
      typeof durationMinutes !== 'number' ||
      !Number.isFinite(durationMinutes) ||
      durationMinutes < 5 ||
      durationMinutes > 300 ||
      !isPlainObject(security) ||
      typeof maxViolations !== 'number' ||
      !Number.isFinite(maxViolations) ||
      maxViolations < 1 ||
      (violationAction !== 'warn' &&
        violationAction !== 'lock' &&
        violationAction !== 'terminate')
    ) {
      return null;
    }

    const readBooleanWithAlias = (
      source: Record<string, unknown>,
      primaryKey: string,
      aliasKey?: string,
      fallback: boolean = false
    ): boolean => {
      if (primaryKey in source && source[primaryKey] !== undefined) {
        return Boolean(source[primaryKey]);
      }
      if (aliasKey && aliasKey in source && source[aliasKey] !== undefined) {
        return Boolean(source[aliasKey]);
      }
      return fallback;
    };

    const parsedSecurity: SecurityConfig = {
      fullscreen: readBooleanWithAlias(security, 'fullscreen', undefined, GLOBAL_SECURITY_POLICY.fullscreen),
      blockCopy: readBooleanWithAlias(security, 'blockCopy', 'copy', GLOBAL_SECURITY_POLICY.blockCopy),
      blockPaste: readBooleanWithAlias(security, 'blockPaste', 'paste', GLOBAL_SECURITY_POLICY.blockPaste),
      blockCut: readBooleanWithAlias(security, 'blockCut', 'cut', GLOBAL_SECURITY_POLICY.blockCut),
      blockContextMenu: readBooleanWithAlias(security, 'blockContextMenu', 'contextMenu', GLOBAL_SECURITY_POLICY.blockContextMenu),
      blockSelection: readBooleanWithAlias(security, 'blockSelection', 'selection', GLOBAL_SECURITY_POLICY.blockSelection),
      detectTabSwitch: readBooleanWithAlias(security, 'detectTabSwitch', 'tabSwitch', GLOBAL_SECURITY_POLICY.detectTabSwitch),
      detectFullscreenExit: readBooleanWithAlias(security, 'detectFullscreenExit', 'fullscreenExit', GLOBAL_SECURITY_POLICY.detectFullscreenExit),
      timer: readBooleanWithAlias(security, 'timer', undefined, GLOBAL_SECURITY_POLICY.timer),
      // Backward compatibility: omitted flags in legacy exam links inherit Global Security Policy (never treated as disabled)
      ultraSensitiveMode: readBooleanWithAlias(
        security,
        'ultraSensitiveMode',
        undefined,
        GLOBAL_SECURITY_POLICY.ultraSensitiveMode
      ),
      detectExternalOverlay: readBooleanWithAlias(
        security,
        'detectExternalOverlay',
        'externalOverlay',
        GLOBAL_SECURITY_POLICY.detectExternalOverlay
      ),
    };

    const decodedConfig: ExamConfig = {
      examId: examId.trim(),
      examName: examName.trim(),
      level: level.trim() as GradeLevel,
      classes: classes.map((c) => c.trim()),
      googleFormUrl:
        typeof googleFormUrl === 'string' && googleFormUrl.trim().length > 0
          ? googleFormUrl.trim()
          : rawExamUrl,
      durationMinutes,
      security: parsedSecurity,
      maxViolations,
      violationAction,
    };

    if (parsedStage) {
      decodedConfig.educationStage = parsedStage;
    }

    if (isValidRombelCount(rombelCount)) {
      decodedConfig.rombelCount = rombelCount;
    }

    if (Array.isArray(majors)) {
      const sanitizedMajors = majors
        .filter(
          (item): item is SmkMajorConfig =>
            isPlainObject(item) &&
            typeof item.name === 'string' &&
            normalizeMajorName(item.name).length > 0 &&
            isValidRombelCount(item.rombelCount)
        )
        .map((item) => ({
          name: normalizeMajorName(item.name),
          rombelCount: item.rombelCount,
        }));
      if (sanitizedMajors.length > 0) {
        decodedConfig.majors = sanitizedMajors;
      }
    }

    if (typeof examUrl === 'string' && examUrl.trim().length > 0) {
      decodedConfig.examUrl = examUrl.trim();
    }

    if (isExamSourceType(examSourceType)) {
      decodedConfig.examSourceType = examSourceType;
    }

    return decodedConfig;
  } catch {
    return null;
  }
}

export function hasInvalidDurationInPayload(encoded: string): boolean {
  if (!encoded || typeof encoded !== 'string') return false;
  try {
    const trimmed = decodeURIComponent(encoded.trim());
    if (!/^[A-Za-z0-9_-]+$/.test(trimmed)) return false;

    let base64 = trimmed.replace(/-/g, '+').replace(/_/g, '/');
    const padLength = (4 - (base64.length % 4)) % 4;
    base64 += '='.repeat(padLength);

    const bytes = base64ToBytes(base64);
    const json = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    const parsed: unknown = JSON.parse(json);

    if (!isPlainObject(parsed)) return false;
    if (!('durationMinutes' in parsed)) return false;

    const duration = parsed.durationMinutes;
    return (
      typeof duration !== 'number' ||
      !Number.isFinite(duration) ||
      duration <= 0
    );
  } catch {
    return false;
  }
}

export function buildSecureExamLink(encodedConfig: string, origin: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  return `${cleanOrigin}/exam/${encodedConfig}`;
}

export interface GeneratedExamResult {
  config: ExamConfig;
  encodedConfig: string;
  secureLink: string;
}

export function createExamPayload(
  input: ExamFormInput,
  origin: string
): GeneratedExamResult {
  const level = input.level as GradeLevel;
  const trimmedUrl = (input.examUrl ?? input.googleFormUrl ?? '').trim();
  const isUniversalMode =
    input.examUrl !== undefined || input.examSourceType !== undefined;
  const cleanStage =
    typeof input.educationStage === 'string' && input.educationStage.trim().length > 0
      ? input.educationStage.trim()
      : undefined;
  const isSmkStage = cleanStage ? stageSupportsMajors(cleanStage) : false;
  const sanitizedMajors =
    isSmkStage && Array.isArray(input.majors)
      ? input.majors
          .filter(
            (item) =>
              normalizeMajorName(item.name).length > 0 &&
              isValidRombelCount(item.rombelCount)
          )
          .map((item) => ({
            name: normalizeMajorName(item.name),
            rombelCount: item.rombelCount,
          }))
      : [];

  const config: ExamConfig = {
    examId: generateExamId(),
    examName: input.examName.trim(),
    ...(cleanStage ? { educationStage: cleanStage } : {}),
    level,
    classes: [...input.classes],
    ...(!isSmkStage && isValidRombelCount(input.rombelCount)
      ? { rombelCount: input.rombelCount }
      : {}),
    ...(sanitizedMajors.length > 0 ? { majors: sanitizedMajors } : {}),
    googleFormUrl: trimmedUrl,
    ...(isUniversalMode
      ? {
          examUrl: trimmedUrl,
          examSourceType: isExamSourceType(input.examSourceType)
            ? input.examSourceType
            : 'auto',
        }
      : {}),
    durationMinutes: Math.round(input.durationMinutes),
    security: { ...input.security },
    maxViolations: Math.round(input.maxViolations),
    violationAction: input.violationAction,
  };

  const encodedConfig = encodeExamConfig(config);
  const secureLink = buildSecureExamLink(encodedConfig, origin);

  return { config, encodedConfig, secureLink };
}

export function slugifyFileName(text: string): string {
  return (
    text
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'ujian'
  );
}

export interface StudentEntryInput {
  fullName: string;
  studentId: string;
  selectedClass: string;
}

export interface StudentEntryErrors {
  fullName?: string;
  studentId?: string;
  selectedClass?: string;
}

export function validateStudentEntry(
  input: StudentEntryInput,
  allowedClasses: readonly string[]
): StudentEntryErrors {
  const errors: StudentEntryErrors = {};

  if (!input.fullName.trim()) {
    errors.fullName = 'Nama Lengkap wajib diisi.';
  }

  if (!input.studentId.trim()) {
    errors.studentId = 'NIS/NISN/NO-PESERTA wajib diisi.';
  }

  if (!input.selectedClass || !allowedClasses.includes(input.selectedClass)) {
    errors.selectedClass = 'Kelas wajib diisi.';
  }

  return errors;
}

export function isStudentEntryComplete(
  input: StudentEntryInput,
  allowedClasses: readonly string[]
): boolean {
  return Object.keys(validateStudentEntry(input, allowedClasses)).length === 0;
}

export function toGoogleFormEmbedUrl(googleFormUrl: string): string {
  const trimmed = googleFormUrl.trim();
  try {
    const parsed = new URL(trimmed);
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
  } catch {
    return trimmed;
  }
}
