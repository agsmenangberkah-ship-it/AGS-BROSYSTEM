import { useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  Globe,
  Link2,
  Lock,
  LogOut,
  QrCode,
  SearchCheck,
  XCircle,
} from 'lucide-react';
import { AdminLoginView } from '../components/AdminLoginView';
import { ExamResultCard } from '../components/ExamResultCard';
import { Header } from '../components/Header';
import { PrintQrSheet } from '../components/PrintQrSheet';
import { SecurityConfigCard } from '../components/SecurityConfigCard';
import { UniversalClassSelector } from '../components/UniversalClassSelector';
import {
  clearAdminAuthSession,
  loadAdminAuthSession,
} from '../utils/adminAuth';
import {
  DEFAULT_SECURITY_CONFIG,
  SCHOOL_INFO,
  createExamPayload,
  generateSmkClasses,
  generateStandardClasses,
  generateUniversalClasses,
  getEducationStage,
  isValidRombelCount,
  stageSupportsMajors,
  validateExamForm,
  type EducationStageId,
  type ExamSourceType,
  type GeneratedExamResult,
  type GradeLevel,
  type SecurityConfig,
  type SmkMajorConfig,
  type ValidationErrors,
  type ViolationAction,
} from '../utils/examConfig';
import {
  EXAM_SOURCE_OPTIONS,
  checkExamLink,
  type ExamLinkCheckResult,
} from '../utils/examSource';
import { generateQrDataUrl } from '../utils/qrCode';

// Admin access is intentionally separated from the student exam interface.
// Admin panel tidak ditautkan dari halaman ujian siswa.

interface AdminPageProps {
  onNavigate: (path: string) => void;
}

export function AdminPage({ onNavigate }: AdminPageProps) {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() =>
    loadAdminAuthSession()
  );
  const [examName, setExamName] = useState('');
  const [educationStage, setEducationStage] = useState<EducationStageId | ''>('');
  const [level, setLevel] = useState<GradeLevel | ''>('');
  const [rombelCount, setRombelCount] = useState<number>(3);
  const [majors, setMajors] = useState<SmkMajorConfig[]>([]);
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);
  const [examSourceType, setExamSourceType] = useState<ExamSourceType>('auto');
  const [examUrl, setExamUrl] = useState('');
  const [linkCheckResult, setLinkCheckResult] =
    useState<ExamLinkCheckResult | null>(null);
  const [durationMinutes, setDurationMinutes] = useState<number>(90);
  const [security, setSecurity] = useState<SecurityConfig>({
    ...DEFAULT_SECURITY_CONFIG,
  });
  const [maxViolations, setMaxViolations] = useState<number>(3);
  const [violationAction, setViolationAction] = useState<ViolationAction>('lock');

  const [errors, setErrors] = useState<ValidationErrors>({});
  const [result, setResult] = useState<GeneratedExamResult | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [isGeneratingQr, setIsGeneratingQr] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);

  const resultSectionRef = useRef<HTMLDivElement | null>(null);

  const availableClasses =
    educationStage && level
      ? generateUniversalClasses({
          educationStage,
          level,
          rombelCount,
          majors,
        })
      : [];
  const allClassesSelected =
    availableClasses.length > 0 &&
    availableClasses.every((cls) => selectedClasses.includes(cls));

  const clearFieldError = (field: keyof ValidationErrors) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleStageChange = (nextStage: EducationStageId | '') => {
    const stageDef = getEducationStage(nextStage);
    setEducationStage(nextStage);
    setLevel('');
    setMajors([]);
    setSelectedClasses([]);
    setRombelCount(stageDef ? stageDef.defaultRombelCount : 3);
    clearFieldError('educationStage');
    clearFieldError('level');
    clearFieldError('rombelCount');
    clearFieldError('majors');
    clearFieldError('classes');
  };

  const handleLevelChange = (nextLevel: GradeLevel | '') => {
    setLevel(nextLevel);
    if (!nextLevel || !educationStage) {
      setSelectedClasses([]);
    } else if (stageSupportsMajors(educationStage)) {
      setSelectedClasses(generateSmkClasses(nextLevel, majors));
    } else if (isValidRombelCount(rombelCount)) {
      setSelectedClasses(generateStandardClasses(nextLevel, rombelCount));
    } else {
      setSelectedClasses([]);
    }
    clearFieldError('level');
    clearFieldError('classes');
  };

  const handleRombelCountChange = (nextCount: number) => {
    const previousAvailable =
      educationStage && level && !stageSupportsMajors(educationStage)
        ? generateStandardClasses(level, rombelCount)
        : [];
    setRombelCount(nextCount);

    if (level && isValidRombelCount(nextCount)) {
      const nextAvailable = generateStandardClasses(level, nextCount);
      setSelectedClasses((prev) => {
        if (prev.length === 0) return nextAvailable;
        const previousSet = new Set(previousAvailable);
        const retained = prev.filter((cls) => nextAvailable.includes(cls));
        const newlyAdded = nextAvailable.filter((cls) => !previousSet.has(cls));
        const combined = new Set([...retained, ...newlyAdded]);
        return nextAvailable.filter((cls) => combined.has(cls));
      });
      clearFieldError('rombelCount');
      clearFieldError('classes');
    } else {
      setSelectedClasses([]);
    }
  };

  const handleAddMajor = (newMajor: SmkMajorConfig) => {
    const nextMajors = [...majors, newMajor];
    setMajors(nextMajors);
    if (level) {
      const nextAvailable = generateSmkClasses(level, nextMajors);
      const addedClasses = generateSmkClasses(level, [newMajor]);
      setSelectedClasses((prev) => {
        const combined = new Set([...prev, ...addedClasses]);
        return nextAvailable.filter((cls) => combined.has(cls));
      });
    }
    clearFieldError('majors');
    clearFieldError('classes');
  };

  const handleUpdateMajorRombel = (majorIndex: number, nextCount: number) => {
    const previousAvailable = level ? generateSmkClasses(level, majors) : [];
    const nextMajors = majors.map((item, idx) =>
      idx === majorIndex ? { ...item, rombelCount: nextCount } : item
    );
    setMajors(nextMajors);

    if (level) {
      const nextAvailable = generateSmkClasses(level, nextMajors);
      setSelectedClasses((prev) => {
        const previousSet = new Set(previousAvailable);
        const retained = prev.filter((cls) => nextAvailable.includes(cls));
        const newlyAdded = nextAvailable.filter((cls) => !previousSet.has(cls));
        const combined = new Set([...retained, ...newlyAdded]);
        return nextAvailable.filter((cls) => combined.has(cls));
      });
    }
    clearFieldError('majors');
    clearFieldError('classes');
  };

  const handleRemoveMajor = (majorIndex: number) => {
    const nextMajors = majors.filter((_, idx) => idx !== majorIndex);
    setMajors(nextMajors);
    if (level) {
      const nextAvailable = generateSmkClasses(level, nextMajors);
      setSelectedClasses((prev) =>
        nextAvailable.filter((cls) => prev.includes(cls))
      );
    } else {
      setSelectedClasses([]);
    }
    clearFieldError('majors');
    clearFieldError('classes');
  };

  const handleToggleClass = (className: string) => {
    setSelectedClasses((prev) => {
      const exists = prev.includes(className);
      const next = exists
        ? prev.filter((item) => item !== className)
        : [...prev, className];

      // Preserve canonical generated class order
      return availableClasses.filter((cls) => next.includes(cls));
    });
    clearFieldError('classes');
  };

  const handleToggleSelectAllClasses = () => {
    if (!level || availableClasses.length === 0) return;
    if (allClassesSelected) {
      setSelectedClasses([]);
    } else {
      setSelectedClasses([...availableClasses]);
      clearFieldError('classes');
    }
  };

  const handleToggleSecurity = (key: keyof SecurityConfig) => {
    setSecurity((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleCheckLink = () => {
    const checked = checkExamLink(examUrl, examSourceType);
    setLinkCheckResult(checked);
    if (checked.status === 'valid') {
      clearFieldError('examUrl');
      clearFieldError('googleFormUrl');
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const isSmk = stageSupportsMajors(educationStage);
    const input = {
      examName,
      educationStage,
      level,
      rombelCount: isSmk ? undefined : rombelCount,
      majors: isSmk ? majors : undefined,
      classes: selectedClasses,
      examUrl,
      googleFormUrl: examUrl,
      examSourceType,
      durationMinutes,
      security,
      maxViolations,
      violationAction,
    };

    const validationErrors = validateExamForm(input);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      if (validationErrors.examUrl || validationErrors.googleFormUrl) {
        setLinkCheckResult(checkExamLink(examUrl, examSourceType));
      }
      return;
    }

    setErrors({});
    setLinkCheckResult(checkExamLink(examUrl, examSourceType));
    const currentOrigin = window.location.origin;
    const generated = createExamPayload(input, currentOrigin);
    setResult(generated);
    setQrError(null);
    setIsGeneratingQr(true);

    try {
      const dataUrl = await generateQrDataUrl(generated.secureLink);
      setQrDataUrl(dataUrl);
    } catch {
      setQrDataUrl('');
      setQrError('QR Code gagal dibuat. Silakan coba buat link ujian kembali.');
    } finally {
      setIsGeneratingQr(false);
    }

    // Bring generated result into view cleanly on smaller screens
    window.requestAnimationFrame(() => {
      resultSectionRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    });
  };

  const handleReset = () => {
    setExamName('');
    setEducationStage('');
    setLevel('');
    setRombelCount(3);
    setMajors([]);
    setSelectedClasses([]);
    setExamSourceType('auto');
    setExamUrl('');
    setLinkCheckResult(null);
    setDurationMinutes(90);
    setSecurity({ ...DEFAULT_SECURITY_CONFIG });
    setMaxViolations(3);
    setViolationAction('lock');
    setErrors({});
    setResult(null);
    setQrDataUrl('');
    setQrError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAdminLogout = () => {
    clearAdminAuthSession();
    setIsAuthenticated(false);
  };

  if (!isAuthenticated) {
    return (
      <AdminLoginView
        onSuccess={() => setIsAuthenticated(true)}
        onNavigate={onNavigate}
      />
    );
  }

  const errorCount = new Set(
    Object.keys(errors).map((k) => (k === 'examUrl' ? 'googleFormUrl' : k))
  ).size;
  const urlError = errors.examUrl ?? errors.googleFormUrl;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Header variant="admin" onNavigate={onNavigate} />

      <main className="no-print mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-6 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold text-teal-700">
              {SCHOOL_INFO.subtitle}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
              Panel Pembuatan Ujian
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-xs text-slate-500">
              Origin aktif:{' '}
              <span className="font-mono font-medium text-slate-700">
                {window.location.origin}
              </span>
            </p>
            <button
              type="button"
              onClick={handleAdminLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Keluar Admin
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* Left Column: Exam Configuration Form */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="space-y-6 lg:col-span-7"
            aria-label="Formulir buat ujian baru"
          >
            {errorCount > 0 && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-800"
              >
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden="true" />
                <div>
                  <p className="font-bold">Periksa kembali data ujian</p>
                  <p className="mt-0.5 text-xs text-red-700">
                    Terdapat {errorCount} kolom yang perlu dilengkapi atau diperbaiki sebelum membuat Secure Exam Link.
                  </p>
                </div>
              </div>
            )}

            {/* Main Card: BUAT UJIAN BARU */}
            <section
              aria-labelledby="create-exam-heading"
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6"
            >
              <div className="flex items-start gap-3 border-b border-slate-100 pb-4">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                  <FileText className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2
                    id="create-exam-heading"
                    className="text-lg font-extrabold tracking-normal text-slate-900"
                  >
                    BUAT UJIAN BARU
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-500">
                    Masukkan data ujian untuk membuat Secure Exam Link.
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-5">
                {/* Field 1: Nama Ujian */}
                <div>
                  <label
                    htmlFor="exam-name-input"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Nama Ujian <span className="text-red-600" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="exam-name-input"
                    type="text"
                    value={examName}
                    onChange={(e) => {
                      setExamName(e.target.value);
                      clearFieldError('examName');
                    }}
                    placeholder="Contoh: PAS Informatika Semester 1"
                    aria-required="true"
                    aria-invalid={Boolean(errors.examName)}
                    className={`mt-1.5 w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-teal-600/20 sm:text-base ${
                      errors.examName
                        ? 'border-red-500 focus:border-red-600'
                        : 'border-slate-300 focus:border-teal-700'
                    }`}
                  />
                  {errors.examName && (
                    <p className="mt-1.5 text-xs font-semibold text-red-600" role="alert">
                      {errors.examName}
                    </p>
                  )}
                </div>

                {/* Field 2 & 3: Universal Jenjang, Tingkat, Rombel / Kompetensi Keahlian, & Kelas */}
                <UniversalClassSelector
                  educationStage={educationStage}
                  level={level}
                  rombelCount={rombelCount}
                  majors={majors}
                  availableClasses={availableClasses}
                  selectedClasses={selectedClasses}
                  errors={errors}
                  onChangeStage={handleStageChange}
                  onChangeLevel={handleLevelChange}
                  onChangeRombelCount={handleRombelCountChange}
                  onAddMajor={handleAddMajor}
                  onUpdateMajorRombel={handleUpdateMajorRombel}
                  onRemoveMajor={handleRemoveMajor}
                  onToggleClass={handleToggleClass}
                  onToggleSelectAll={handleToggleSelectAllClasses}
                />

                {/* Field 5: Durasi Ujian */}
                <div>
                  <label
                    htmlFor="duration-input"
                    className="block text-sm font-semibold text-slate-800"
                  >
                    Durasi Ujian <span className="text-red-600" aria-hidden="true">*</span>
                  </label>
                  <div className="relative mt-1.5 flex items-center sm:max-w-xs">
                    <Clock
                      className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="duration-input"
                      type="number"
                      min={5}
                      max={300}
                      value={Number.isNaN(durationMinutes) ? '' : durationMinutes}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setDurationMinutes(raw === '' ? Number.NaN : Number(raw));
                        clearFieldError('durationMinutes');
                      }}
                      aria-required="true"
                      aria-invalid={Boolean(errors.durationMinutes)}
                      className={`w-full rounded-lg border bg-white py-2.5 pl-10 pr-16 text-sm font-semibold text-slate-900 tabular-nums transition-colors focus:outline-none focus:ring-2 focus:ring-teal-600/20 sm:text-base ${
                        errors.durationMinutes
                          ? 'border-red-500 focus:border-red-600'
                          : 'border-slate-300 focus:border-teal-700'
                      }`}
                    />
                    <span className="pointer-events-none absolute right-3.5 text-xs font-semibold text-slate-500">
                      menit
                    </span>
                  </div>
                  {errors.durationMinutes ? (
                    <p className="mt-1.5 text-xs font-semibold text-red-600" role="alert">
                      {errors.durationMinutes}
                    </p>
                  ) : (
                    <p className="mt-1.5 text-xs text-slate-500">
                      Rentang 5 – 300 menit (default 90 menit).
                    </p>
                  )}
                </div>

                {/* Field 4: Universal Exam Source (Jenis Sumber Ujian + Link Ujian + CEK LINK) */}
                <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                  <div>
                    <label
                      htmlFor="exam-source-type-select"
                      className="block text-sm font-semibold text-slate-800"
                    >
                      Jenis Sumber Ujian
                    </label>
                    <div className="relative mt-1.5">
                      <Globe
                        className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400"
                        aria-hidden="true"
                      />
                      <select
                        id="exam-source-type-select"
                        data-testid="exam-source-type-select"
                        value={examSourceType}
                        onChange={(e) => {
                          setExamSourceType(e.target.value as ExamSourceType);
                          setLinkCheckResult(null);
                          clearFieldError('examUrl');
                          clearFieldError('googleFormUrl');
                        }}
                        className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm font-medium text-slate-900 transition-colors focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-600/20 sm:text-base"
                      >
                        {EXAM_SOURCE_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="google-form-url-input"
                      className="block text-sm font-semibold text-slate-800"
                    >
                      Link Ujian <span className="text-red-600" aria-hidden="true">*</span>
                    </label>
                    <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
                      <div className="relative flex-1">
                        <Link2
                          className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400"
                          aria-hidden="true"
                        />
                        <input
                          id="google-form-url-input"
                          data-testid="exam-url-input"
                          type="url"
                          value={examUrl}
                          onChange={(e) => {
                            setExamUrl(e.target.value);
                            setLinkCheckResult(null);
                            clearFieldError('examUrl');
                            clearFieldError('googleFormUrl');
                          }}
                          placeholder="Tempel link Google Forms, Microsoft Forms, Web Exam, atau LMS (https://...)"
                          aria-required="true"
                          aria-invalid={Boolean(urlError)}
                          className={`w-full rounded-lg border bg-white py-3 pl-10 pr-4 font-mono text-xs text-slate-900 placeholder:font-sans placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 focus:ring-teal-600/20 sm:text-sm ${
                            urlError
                              ? 'border-red-500 focus:border-red-600'
                              : 'border-slate-300 focus:border-teal-700'
                          }`}
                        />
                      </div>

                      <button
                        type="button"
                        data-testid="check-link-button"
                        onClick={handleCheckLink}
                        className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-4 py-2.5 text-xs font-extrabold tracking-wide text-teal-800 transition-colors hover:border-teal-300 hover:bg-teal-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 whitespace-nowrap"
                      >
                        <SearchCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                        CEK LINK
                      </button>
                    </div>

                    {urlError ? (
                      <p className="mt-1.5 text-xs font-semibold text-red-600" role="alert">
                        {urlError}
                      </p>
                    ) : (
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                        Mendukung Google Forms, Microsoft Forms, Web Exam sekolah, LMS, atau URL ujian HTTPS lainnya.
                      </p>
                    )}

                    {/* CEK LINK Result Banner */}
                    {linkCheckResult && (
                      <div
                        role={linkCheckResult.status === 'valid' ? 'status' : 'alert'}
                        data-testid="link-check-result"
                        data-check-status={linkCheckResult.status}
                        className={`mt-3 flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed ${
                          linkCheckResult.status === 'valid'
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                            : linkCheckResult.status === 'unsupported'
                              ? 'border-amber-300 bg-amber-50 text-amber-950'
                              : 'border-red-200 bg-red-50 text-red-950'
                        }`}
                      >
                        {linkCheckResult.status === 'valid' ? (
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
                            aria-hidden="true"
                          />
                        ) : linkCheckResult.status === 'unsupported' ? (
                          <AlertTriangle
                            className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                            aria-hidden="true"
                          />
                        ) : (
                          <XCircle
                            className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                            aria-hidden="true"
                          />
                        )}
                        <div className="min-w-0">
                          <p className="font-extrabold tracking-wide">
                            {linkCheckResult.status === 'valid'
                              ? '✓ '
                              : linkCheckResult.status === 'unsupported'
                                ? '⚠️ '
                                : '✕ '}
                            {linkCheckResult.title}
                          </p>
                          <p className="mt-0.5 font-medium">
                            {linkCheckResult.message}
                          </p>
                          {linkCheckResult.note && (
                            <p className="mt-1 opacity-90">{linkCheckResult.note}</p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <div
                    data-testid="admin-google-form-config-notice"
                    className="rounded-lg border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-xs leading-relaxed text-amber-950"
                  >
                    <p className="font-bold text-amber-900">
                      Catatan Pengaturan Sumber Ujian &amp; Google Form (Pengawas / Admin)
                    </p>
                    <p className="mt-1 text-amber-900/90">
                      AGS-EXAM-BRO System tidak membypass autentikasi Google atau header
                      keamanan (X-Frame-Options/CSP). Untuk Google Forms,
                      nonaktifkan <strong>Wajib login (Require sign-in)</strong>,{' '}
                      <strong>Batasi ke 1 jawaban (Limit to 1 response)</strong>,{' '}
                      <strong>Kumpulkan email terverifikasi</strong>, dan{' '}
                      <strong>Upload file</strong>. Untuk Microsoft Forms / Web
                      Exam / LMS, pastikan link mendukung mode Secure Embed.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Field 6 + Violation Limits Card */}
            <SecurityConfigCard
              security={security}
              maxViolations={maxViolations}
              violationAction={violationAction}
              maxViolationsError={errors.maxViolations}
              onToggleSecurity={handleToggleSecurity}
              onChangeMaxViolations={(val) => {
                setMaxViolations(val);
                clearFieldError('maxViolations');
              }}
              onChangeViolationAction={setViolationAction}
            />

            {/* Primary Action Button */}
            <div>
              <button
                type="submit"
                className="inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-xl bg-teal-700 px-6 py-3.5 text-sm font-extrabold tracking-wide text-white shadow-xs transition-colors duration-150 hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 sm:text-base whitespace-nowrap"
              >
                <Lock className="h-5 w-5 shrink-0 text-teal-200" aria-hidden="true" />
                BUAT LINK UJIAN
              </button>
            </div>
          </form>

          {/* Right Column: Generated Secure Exam Link & QR Code */}
          <div ref={resultSectionRef} className="lg:sticky lg:top-6 lg:col-span-5">
            {result ? (
              <ExamResultCard
                result={result}
                qrDataUrl={qrDataUrl}
                isGeneratingQr={isGeneratingQr}
                qrError={qrError}
                onReset={handleReset}
              />
            ) : (
              <aside
                aria-label="Informasi hasil link ujian"
                className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center sm:p-8"
              >
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <QrCode className="h-7 w-7" aria-hidden="true" />
                </div>
                <h2 className="mt-4 text-base font-bold text-slate-900">
                  Secure Exam Link &amp; QR Code
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Lengkapi data ujian di sebelah kiri lalu tekan{' '}
                  <strong className="font-semibold text-slate-800">
                    BUAT LINK UJIAN
                  </strong>{' '}
                  untuk menghasilkan tautan ujian terenkode dan QR Code siap cetak.
                </p>

                <div className="mt-6 rounded-lg bg-slate-50 px-4 py-3 text-left text-xs text-slate-600">
                  <p className="font-semibold text-slate-700">Format tautan otomatis:</p>
                  <p className="mt-1 break-all font-mono text-[11px] text-slate-500">
                    {window.location.origin}/exam/&lt;encoded-config&gt;
                  </p>
                </div>
              </aside>
            )}
          </div>
        </div>
      </main>

      {/* Dedicated Print Layout for QR Code */}
      {result && <PrintQrSheet config={result.config} qrDataUrl={qrDataUrl} />}

      <footer className="no-print border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:px-6">
          <p>{SCHOOL_INFO.subtitle}</p>
          <p>{SCHOOL_INFO.appName} · Panel Admin / Panitia</p>
        </div>
      </footer>
    </div>
  );
}
