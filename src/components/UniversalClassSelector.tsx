import { useState, type KeyboardEvent } from 'react';
import { Layers, Minus, Plus, Trash2 } from 'lucide-react';
import {
  EDUCATION_STAGES,
  MAX_ROMBEL_COUNT,
  MIN_ROMBEL_COUNT,
  ROMBEL_LETTERS,
  getLevelsForStage,
  hasDuplicateMajor,
  isValidRombelCount,
  normalizeMajorName,
  stageSupportsMajors,
  type EducationStageId,
  type SmkMajorConfig,
} from '../utils/educationHierarchy';
import type { GradeLevel, ValidationErrors } from '../utils/examConfig';

interface UniversalClassSelectorProps {
  educationStage: EducationStageId | '';
  level: GradeLevel | '';
  rombelCount: number;
  majors: SmkMajorConfig[];
  availableClasses: string[];
  selectedClasses: string[];
  errors: ValidationErrors;
  onChangeStage: (nextStage: EducationStageId | '') => void;
  onChangeLevel: (nextLevel: GradeLevel | '') => void;
  onChangeRombelCount: (nextCount: number) => void;
  onAddMajor: (major: SmkMajorConfig) => void;
  onUpdateMajorRombel: (majorIndex: number, nextCount: number) => void;
  onRemoveMajor: (majorIndex: number) => void;
  onToggleClass: (className: string) => void;
  onToggleSelectAll: () => void;
}

function formatClassRangePreview(
  level: string,
  rombelCount: number,
  majorName?: string
): string {
  if (!level || !isValidRombelCount(rombelCount)) return '';
  const suffix = majorName ? ` ${majorName}` : '';
  const first = `${level}-${ROMBEL_LETTERS[0]}${suffix}`;
  if (rombelCount === 1) return first;
  const last = `${level}-${ROMBEL_LETTERS[rombelCount - 1]}${suffix}`;
  return `${first} s/d ${last}`;
}

export function UniversalClassSelector({
  educationStage,
  level,
  rombelCount,
  majors,
  availableClasses,
  selectedClasses,
  errors,
  onChangeStage,
  onChangeLevel,
  onChangeRombelCount,
  onAddMajor,
  onUpdateMajorRombel,
  onRemoveMajor,
  onToggleClass,
  onToggleSelectAll,
}: UniversalClassSelectorProps) {
  const [majorNameDraft, setMajorNameDraft] = useState('');
  const [majorRombelDraft, setMajorRombelDraft] = useState<number>(2);
  const [majorDraftError, setMajorDraftError] = useState<string | null>(null);

  const stageLevels = getLevelsForStage(educationStage);
  const isSmkStage = stageSupportsMajors(educationStage);
  const allClassesSelected =
    availableClasses.length > 0 &&
    availableClasses.every((cls) => selectedClasses.includes(cls));

  const handleAddMajorClick = () => {
    const cleanName = normalizeMajorName(majorNameDraft);
    if (!cleanName) {
      setMajorDraftError('Masukkan nama kompetensi keahlian (contoh: RPL, TKJ, AKL).');
      return;
    }
    if (hasDuplicateMajor(majors, cleanName)) {
      setMajorDraftError(`Kompetensi keahlian "${cleanName}" sudah ditambahkan.`);
      return;
    }
    if (!isValidRombelCount(majorRombelDraft)) {
      setMajorDraftError(
        `Jumlah rombel harus antara ${MIN_ROMBEL_COUNT}–${MAX_ROMBEL_COUNT} (A–Z).`
      );
      return;
    }

    onAddMajor({ name: cleanName, rombelCount: majorRombelDraft });
    setMajorNameDraft('');
    setMajorRombelDraft(2);
    setMajorDraftError(null);
  };

  const handleMajorInputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddMajorClick();
    }
  };

  const handleStepRombel = (delta: number) => {
    const base = isValidRombelCount(rombelCount) ? rombelCount : MIN_ROMBEL_COUNT;
    const next = Math.min(MAX_ROMBEL_COUNT, Math.max(MIN_ROMBEL_COUNT, base + delta));
    onChangeRombelCount(next);
  };

  return (
    <div className="space-y-5">
      {/* Row: Jenjang & Tingkat */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {/* Field: Jenjang */}
        <div>
          <label
            htmlFor="education-stage-select"
            className="block text-sm font-semibold text-slate-800"
          >
            Jenjang <span className="text-red-600" aria-hidden="true">*</span>
          </label>
          <select
            id="education-stage-select"
            data-testid="education-stage-select"
            value={educationStage}
            onChange={(e) => onChangeStage(e.target.value as EducationStageId | '')}
            aria-required="true"
            aria-invalid={Boolean(errors.educationStage)}
            className={`mt-1.5 w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 transition-colors focus:outline-none focus:ring-2 focus:ring-teal-600/20 sm:text-base ${
              errors.educationStage
                ? 'border-red-500 focus:border-red-600'
                : 'border-slate-300 focus:border-teal-700'
            }`}
          >
            <option value="">Pilih Jenjang</option>
            {EDUCATION_STAGES.map((stage) => (
              <option key={stage.id} value={stage.id}>
                {stage.label} — {stage.description}
              </option>
            ))}
          </select>
          {errors.educationStage ? (
            <p className="mt-1.5 text-xs font-semibold text-red-600" role="alert">
              {errors.educationStage}
            </p>
          ) : (
            <p className="mt-1.5 text-xs text-slate-500">
              Tingkat akan menyesuaikan otomatis berdasarkan jenjang.
            </p>
          )}
        </div>

        {/* Field: Tingkat (otomatis berdasarkan Jenjang) */}
        <div>
          <label
            htmlFor="level-select"
            className="block text-sm font-semibold text-slate-800"
          >
            Tingkat <span className="text-red-600" aria-hidden="true">*</span>
          </label>
          <select
            id="level-select"
            data-testid="level-select"
            value={level}
            disabled={!educationStage}
            onChange={(e) => onChangeLevel(e.target.value as GradeLevel | '')}
            aria-required="true"
            aria-invalid={Boolean(errors.level)}
            className={`mt-1.5 w-full rounded-lg border px-3.5 py-2.5 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-teal-600/20 sm:text-base ${
              !educationStage
                ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400'
                : errors.level
                  ? 'border-red-500 bg-white text-slate-900 focus:border-red-600'
                  : 'border-slate-300 bg-white text-slate-900 focus:border-teal-700'
            }`}
          >
            <option value="">
              {educationStage ? 'Pilih Tingkat' : 'Pilih Jenjang terlebih dahulu'}
            </option>
            {stageLevels.map((grade) => (
              <option key={grade} value={grade}>
                Tingkat {grade}
              </option>
            ))}
          </select>
          {errors.level ? (
            <p className="mt-1.5 text-xs font-semibold text-red-600" role="alert">
              {errors.level}
            </p>
          ) : educationStage ? (
            <p className="mt-1.5 text-xs text-slate-500">
              Tingkat otomatis {educationStage}: {stageLevels.join(', ')}.
            </p>
          ) : null}
        </div>
      </div>

      {/* Standard Stages (SD / SMP / SMA): Jumlah Rombel */}
      {educationStage && level && !isSmkStage && (
        <div
          data-testid="rombel-config-panel"
          className="rounded-lg border border-slate-200 bg-slate-50/70 p-4"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <label
                htmlFor="rombel-count-input"
                className="block text-sm font-semibold text-slate-800"
              >
                Jumlah Rombel <span className="text-red-600" aria-hidden="true">*</span>
              </label>
              <p className="mt-0.5 text-xs text-slate-500">
                Mendukung 1–26 rombel (A–Z). Kelas dibuat otomatis.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Kurangi jumlah rombel"
                onClick={() => handleStepRombel(-1)}
                disabled={isValidRombelCount(rombelCount) && rombelCount <= MIN_ROMBEL_COUNT}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 transition-colors hover:border-teal-600 hover:bg-teal-50 hover:text-teal-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <input
                id="rombel-count-input"
                data-testid="rombel-count-input"
                type="number"
                min={MIN_ROMBEL_COUNT}
                max={MAX_ROMBEL_COUNT}
                value={Number.isNaN(rombelCount) ? '' : rombelCount}
                onChange={(e) => {
                  const raw = e.target.value;
                  onChangeRombelCount(raw === '' ? Number.NaN : Number(raw));
                }}
                aria-invalid={Boolean(errors.rombelCount)}
                className={`h-10 w-20 rounded-lg border bg-white px-2.5 text-center text-sm font-bold text-slate-900 tabular-nums transition-colors focus:outline-none focus:ring-2 focus:ring-teal-600/20 ${
                  errors.rombelCount
                    ? 'border-red-500 focus:border-red-600'
                    : 'border-slate-300 focus:border-teal-700'
                }`}
              />
              <button
                type="button"
                aria-label="Tambah jumlah rombel"
                onClick={() => handleStepRombel(1)}
                disabled={isValidRombelCount(rombelCount) && rombelCount >= MAX_ROMBEL_COUNT}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 transition-colors hover:border-teal-600 hover:bg-teal-50 hover:text-teal-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {errors.rombelCount ? (
            <p className="mt-2 text-xs font-semibold text-red-600" role="alert">
              {errors.rombelCount}
            </p>
          ) : isValidRombelCount(rombelCount) ? (
            <p className="mt-2.5 text-xs font-medium text-teal-800">
              Format otomatis:{' '}
              <span className="font-mono font-bold">
                {formatClassRangePreview(level, rombelCount)}
              </span>{' '}
              ({rombelCount} rombel)
            </p>
          ) : null}
        </div>
      )}

      {/* SMK Stage: Manual Kompetensi Keahlian Builder */}
      {educationStage && level && isSmkStage && (
        <div
          data-testid="smk-majors-panel"
          className="space-y-4 rounded-lg border border-teal-200/80 bg-teal-50/40 p-4"
        >
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-100 text-teal-800">
              <Layers className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Kompetensi Keahlian SMK (Input Manual){' '}
                <span className="text-red-600" aria-hidden="true">*</span>
              </h3>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                Tambahkan kompetensi keahlian sesuai sekolah (contoh: RPL, TKJ, AKL, MPLB, TKR) beserta jumlah rombel (1–26 / A–Z). Format kelas otomatis:{' '}
                <span className="font-mono font-semibold text-teal-900">
                  {level}-A RPL
                </span>
                .
              </p>
            </div>
          </div>

          {/* Add Major Form Controls */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
            <div className="sm:col-span-6">
              <label
                htmlFor="smk-major-name-input"
                className="block text-xs font-semibold text-slate-700"
              >
                Nama Kompetensi Keahlian
              </label>
              <input
                id="smk-major-name-input"
                data-testid="smk-major-name-input"
                type="text"
                value={majorNameDraft}
                onChange={(e) => {
                  setMajorNameDraft(e.target.value);
                  if (majorDraftError) setMajorDraftError(null);
                }}
                onKeyDown={handleMajorInputKeyDown}
                placeholder="Contoh: RPL, TKJ, AKL, MPLB, TKR"
                className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>

            <div className="sm:col-span-3">
              <label
                htmlFor="smk-major-rombel-input"
                className="block text-xs font-semibold text-slate-700"
              >
                Jumlah Rombel
              </label>
              <input
                id="smk-major-rombel-input"
                data-testid="smk-major-rombel-input"
                type="number"
                min={MIN_ROMBEL_COUNT}
                max={MAX_ROMBEL_COUNT}
                value={Number.isNaN(majorRombelDraft) ? '' : majorRombelDraft}
                onChange={(e) => {
                  const raw = e.target.value;
                  setMajorRombelDraft(raw === '' ? Number.NaN : Number(raw));
                  if (majorDraftError) setMajorDraftError(null);
                }}
                onKeyDown={handleMajorInputKeyDown}
                className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-center text-sm font-bold text-slate-900 tabular-nums focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
            </div>

            <div className="flex items-end sm:col-span-3">
              <button
                type="button"
                data-testid="add-major-button"
                onClick={handleAddMajorClick}
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-bold tracking-wide text-white transition-colors hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap"
              >
                <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                Tambah
              </button>
            </div>
          </div>

          {majorDraftError && (
            <p className="text-xs font-semibold text-red-600" role="alert">
              {majorDraftError}
            </p>
          )}

          {errors.majors && (
            <p className="text-xs font-semibold text-red-600" role="alert">
              {errors.majors}
            </p>
          )}

          {/* Added Majors List */}
          {majors.length > 0 ? (
            <ul className="space-y-2" aria-label="Daftar kompetensi keahlian">
              {majors.map((major, index) => (
                <li
                  key={`${major.name.toLowerCase()}-${index}`}
                  data-testid={`smk-major-item-${index}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900">{major.name}</p>
                    <p className="mt-0.5 font-mono text-xs text-teal-800">
                      {formatClassRangePreview(level, major.rombelCount, major.name)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                      <span>Rombel:</span>
                      <input
                        type="number"
                        min={MIN_ROMBEL_COUNT}
                        max={MAX_ROMBEL_COUNT}
                        value={Number.isNaN(major.rombelCount) ? '' : major.rombelCount}
                        aria-label={`Jumlah rombel ${major.name}`}
                        onChange={(e) => {
                          const raw = e.target.value;
                          onUpdateMajorRombel(
                            index,
                            raw === '' ? Number.NaN : Number(raw)
                          );
                        }}
                        className="h-9 w-16 rounded-md border border-slate-300 bg-slate-50 px-2 text-center text-xs font-bold text-slate-900 tabular-nums focus:border-teal-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => onRemoveMajor(index)}
                      aria-label={`Hapus kompetensi ${major.name}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-lg border border-dashed border-teal-200 bg-white/80 px-3.5 py-3 text-center text-xs text-slate-500">
              Belum ada kompetensi keahlian. Masukkan nama kompetensi (misal: RPL) lalu klik <strong>Tambah</strong>.
            </p>
          )}
        </div>
      )}

      {/* Generated Classes Grid */}
      {availableClasses.length > 0 && (
        <fieldset
          data-testid="generated-classes-fieldset"
          className="rounded-lg border border-slate-200 bg-slate-50/70 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <legend className="text-sm font-semibold text-slate-800">
              Kelas {educationStage} Tingkat {level}{' '}
              <span className="font-normal text-slate-500 tabular-nums">
                ({selectedClasses.length}/{availableClasses.length})
              </span>{' '}
              <span className="text-red-600" aria-hidden="true">*</span>
            </legend>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold tracking-wide text-teal-700 hover:text-teal-900">
              <input
                type="checkbox"
                checked={allClassesSelected}
                onChange={onToggleSelectAll}
                className="h-4 w-4 rounded border-slate-300 accent-teal-700"
              />
              <span>PILIH SEMUA</span>
            </label>
          </div>

          <div
            className={`mt-3 grid gap-2.5 ${
              isSmkStage
                ? 'grid-cols-2 sm:grid-cols-3'
                : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4'
            }`}
          >
            {availableClasses.map((className) => {
              const checked = selectedClasses.includes(className);
              return (
                <label
                  key={className}
                  className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors duration-150 ${
                    checked
                      ? 'border-teal-700 bg-teal-700 text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:border-teal-500 hover:bg-teal-50/50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleClass(className)}
                    className="h-4 w-4 shrink-0 rounded accent-teal-300"
                  />
                  <span className="truncate">{className}</span>
                </label>
              );
            })}
          </div>

          {errors.classes && (
            <p className="mt-2.5 text-xs font-semibold text-red-600" role="alert">
              {errors.classes}
            </p>
          )}
        </fieldset>
      )}

      {availableClasses.length === 0 && errors.classes && (
        <p className="text-xs font-semibold text-red-600" role="alert">
          {errors.classes}
        </p>
      )}
    </div>
  );
}
