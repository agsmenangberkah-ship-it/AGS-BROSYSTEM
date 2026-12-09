/**
 * Universal Education Hierarchy Module (Jenjang -> Tingkat -> Rombel / Kompetensi Keahlian -> Kelas)
 *
 * Extensible registry supporting SD, SMP, SMA, SMK and future stages
 * while preserving 100% backward compatibility with legacy VII/VIII/IX exam links.
 */

export interface EducationStageDefinition {
  id: string;
  label: string;
  description: string;
  levels: readonly string[];
  supportsMajors: boolean;
  defaultRombelCount: number;
}

export interface SmkMajorConfig {
  name: string;
  rombelCount: number;
}

export const MIN_ROMBEL_COUNT = 1;
export const MAX_ROMBEL_COUNT = 26;

export const ROMBEL_LETTERS: readonly string[] = Array.from(
  { length: MAX_ROMBEL_COUNT },
  (_, index) => String.fromCharCode(65 + index)
);

/**
 * Extensible Jenjang registry.
 * To add new education stages in the future (e.g. MI, MTs, MA, PKBM),
 * append an entry here without changing form or validation logic.
 */
export const EDUCATION_STAGES: readonly EducationStageDefinition[] = [
  {
    id: 'SD',
    label: 'SD',
    description: 'Sekolah Dasar (Tingkat 1–6)',
    levels: ['1', '2', '3', '4', '5', '6'],
    supportsMajors: false,
    defaultRombelCount: 3,
  },
  {
    id: 'SMP',
    label: 'SMP',
    description: 'Sekolah Menengah Pertama (Tingkat 7–9)',
    levels: ['7', '8', '9'],
    supportsMajors: false,
    defaultRombelCount: 4,
  },
  {
    id: 'SMA',
    label: 'SMA',
    description: 'Sekolah Menengah Atas (Tingkat 10–12)',
    levels: ['10', '11', '12'],
    supportsMajors: false,
    defaultRombelCount: 4,
  },
  {
    id: 'SMK',
    label: 'SMK',
    description: 'Sekolah Menengah Kejuruan (Tingkat 10–12 + Kompetensi Keahlian)',
    levels: ['10', '11', '12'],
    supportsMajors: true,
    defaultRombelCount: 2,
  },
] as const;

export type EducationStageId = 'SD' | 'SMP' | 'SMA' | 'SMK' | (string & {});

export const LEGACY_GRADE_LEVELS = ['VII', 'VIII', 'IX'] as const;
export type LegacyGradeLevel = (typeof LEGACY_GRADE_LEVELS)[number];

export const UNIVERSAL_GRADE_LEVELS: readonly string[] = Array.from(
  new Set(EDUCATION_STAGES.flatMap((stage) => stage.levels))
);

export function getEducationStage(
  stageId?: string | null
): EducationStageDefinition | null {
  if (!stageId || typeof stageId !== 'string') return null;
  const normalized = stageId.trim().toUpperCase();
  return (
    EDUCATION_STAGES.find((stage) => stage.id.toUpperCase() === normalized) ??
    null
  );
}

export function isKnownEducationStage(stageId?: string | null): boolean {
  return getEducationStage(stageId) !== null;
}

export function getLevelsForStage(stageId?: string | null): readonly string[] {
  const stage = getEducationStage(stageId);
  return stage ? stage.levels : [];
}

export function stageSupportsMajors(stageId?: string | null): boolean {
  return Boolean(getEducationStage(stageId)?.supportsMajors);
}

export function isValidRombelCount(count: unknown): count is number {
  return (
    typeof count === 'number' &&
    Number.isFinite(count) &&
    Number.isInteger(count) &&
    count >= MIN_ROMBEL_COUNT &&
    count <= MAX_ROMBEL_COUNT
  );
}

export function clampRombelCount(count: number): number {
  if (!Number.isFinite(count)) return MIN_ROMBEL_COUNT;
  return Math.min(MAX_ROMBEL_COUNT, Math.max(MIN_ROMBEL_COUNT, Math.round(count)));
}

export function normalizeMajorName(rawName: string): string {
  return rawName.trim().replace(/\s+/g, ' ');
}

export function isValidGradeLevel(
  level: unknown,
  stageId?: string | null
): boolean {
  if (typeof level !== 'string') return false;
  const trimmed = level.trim();
  if (!trimmed) return false;

  if (stageId && stageId.trim()) {
    const stage = getEducationStage(stageId);
    if (!stage) return false;
    return stage.levels.includes(trimmed);
  }

  return (
    (LEGACY_GRADE_LEVELS as readonly string[]).includes(trimmed) ||
    UNIVERSAL_GRADE_LEVELS.includes(trimmed)
  );
}

/**
 * Generates standard class labels:
 * Example: level="6", rombelCount=5 -> ["6-A", "6-B", "6-C", "6-D", "6-E"]
 * Supports 1..26 rombel (A..Z).
 */
export function generateStandardClasses(
  level: string,
  rombelCount: number
): string[] {
  const cleanLevel = level.trim();
  if (!cleanLevel || !isValidRombelCount(rombelCount)) {
    return [];
  }

  return ROMBEL_LETTERS.slice(0, rombelCount).map(
    (letter) => `${cleanLevel}-${letter}`
  );
}

/**
 * Generates SMK class labels combining Tingkat + Rombel + Kompetensi Keahlian:
 * Example: level="12", majors=[{ name: "RPL", rombelCount: 3 }, { name: "TKJ", rombelCount: 2 }]
 * -> ["12-A RPL", "12-B RPL", "12-C RPL", "12-A TKJ", "12-B TKJ"]
 *
 * Deduplicates majors case-insensitively to prevent class name collisions.
 */
export function generateSmkClasses(
  level: string,
  majors: readonly SmkMajorConfig[]
): string[] {
  const cleanLevel = level.trim();
  if (!cleanLevel || !Array.isArray(majors) || majors.length === 0) {
    return [];
  }

  const seenMajorKeys = new Set<string>();
  const seenClasses = new Set<string>();
  const result: string[] = [];

  for (const major of majors) {
    const cleanName = normalizeMajorName(major.name);
    if (!cleanName || !isValidRombelCount(major.rombelCount)) continue;

    const majorKey = cleanName.toLowerCase();
    if (seenMajorKeys.has(majorKey)) continue;
    seenMajorKeys.add(majorKey);

    const letters = ROMBEL_LETTERS.slice(0, major.rombelCount);
    for (const letter of letters) {
      const classLabel = `${cleanLevel}-${letter} ${cleanName}`;
      const classKey = classLabel.toLowerCase();
      if (!seenClasses.has(classKey)) {
        seenClasses.add(classKey);
        result.push(classLabel);
      }
    }
  }

  return result;
}

/**
 * Checks whether a candidate Kompetensi Keahlian name already exists (case-insensitive).
 */
export function hasDuplicateMajor(
  majors: readonly SmkMajorConfig[],
  candidateName: string
): boolean {
  const key = normalizeMajorName(candidateName).toLowerCase();
  if (!key) return false;
  return majors.some(
    (major) => normalizeMajorName(major.name).toLowerCase() === key
  );
}

/**
 * Unified class generator for any stage (SD, SMP, SMA, SMK, or future stages).
 */
export function generateUniversalClasses(options: {
  educationStage: string;
  level: string;
  rombelCount?: number;
  majors?: readonly SmkMajorConfig[];
}): string[] {
  const { educationStage, level, rombelCount, majors } = options;
  const stage = getEducationStage(educationStage);
  if (!stage || !stage.levels.includes(level.trim())) {
    return [];
  }

  if (stage.supportsMajors) {
    return generateSmkClasses(level, majors ?? []);
  }

  if (!isValidRombelCount(rombelCount)) {
    return [];
  }

  return generateStandardClasses(level, rombelCount);
}

/**
 * Formats stage + level cleanly for display cards, verification screens, and print sheets.
 * Preserves legacy display when educationStage is absent (e.g., "IX").
 */
export function formatExamLevelLabel(
  level: string,
  educationStage?: string | null
): string {
  const cleanStage = educationStage?.trim();
  const cleanLevel = level.trim();
  if (cleanStage) {
    return `${cleanStage} · Tingkat ${cleanLevel}`;
  }
  return cleanLevel;
}
