import { AlertTriangle, Loader2, RefreshCw, ShieldAlert } from 'lucide-react';
import type { ResolvedExamSource } from '../utils/examSource';
import { SECURE_EXAM_IFRAME_SANDBOX } from '../utils/examSecurity';

// SecureExamContainer renders any supported exam provider inside STANSA
// (Google Forms, Microsoft Forms, School Web Exam, LMS, Custom Exam).
//
// Security Engine, Timer, Student Session, and Violation Counter live OUTSIDE
// this container so security policies apply identically across all providers.
//
// Strictly respects Cross-Origin Isolation:
// - NEVER accesses iframe.contentWindow.document
// - NEVER adds transparent click-blocking overlays over the exam content
// - NEVER bypasses X-Frame-Options, Content-Security-Policy, or provider auth
// - Fails safely when a provider disallows Secure Embed

export type SecureContainerState = 'loading' | 'loaded' | 'timeout' | 'fallback';

interface SecureExamContainerProps {
  source: ResolvedExamSource;
  iframeState: SecureContainerState;
  iframeReloadKey: number;
  iframeReloadCount: number;
  onIframeLoad: () => void;
  onIframeError: () => void;
  onReloadContent: () => void;
}

export function SecureExamContainer({
  source,
  iframeState,
  iframeReloadKey,
  iframeReloadCount,
  onIframeLoad,
  onIframeError,
  onReloadContent,
}: SecureExamContainerProps) {
  const isGoogleForms = source.provider === 'google_forms';

  // Fail safely when a provider is known to reject Secure Embed (X-Frame-Options / CSP).
  // NEVER auto-open Chrome or bypass provider security.
  if (!source.capabilities.supportsEmbed) {
    return (
      <div
        role="alert"
        data-testid="unsupported-embed-view"
        data-exam-provider={source.provider}
        data-embed-supported="false"
        className="flex h-full w-full flex-col items-center justify-center px-6 text-center"
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
          <ShieldAlert className="h-7 w-7" aria-hidden="true" />
        </div>
        <h2 className="mt-5 text-lg font-extrabold tracking-normal text-slate-950 sm:text-xl">
          SUMBER UJIAN TIDAK MENDUKUNG SECURE EMBED
        </h2>
        <p className="mt-2.5 max-w-md text-sm leading-relaxed text-slate-700">
          Link ujian ini tidak dapat ditampilkan secara aman di dalam
          AGS-EXAM-BRO System. Platform ujian tidak mengizinkan ditampilkan di
          dalam AGS-EXAM-BRO System.
        </p>
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-600 sm:text-sm">
          Gunakan platform/link ujian yang mendukung Secure Embed atau WebView,
          atau hubungi pengawas/panitia ujian. Jangan keluar dari halaman
          AGS-EXAM-BRO System.
        </p>
      </div>
    );
  }

  if (iframeState === 'fallback') {
    return (
      <div
        role="alert"
        data-testid="iframe-fallback-view"
        data-exam-provider={source.provider}
        data-embed-supported="true"
        className="flex h-full w-full flex-col items-center justify-center px-6 text-center"
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
          <AlertTriangle className="h-7 w-7" aria-hidden="true" />
        </div>
        <h2 className="mt-5 text-lg font-extrabold tracking-normal text-slate-950 sm:text-xl">
          {isGoogleForms
            ? 'FORM BELUM TAMPIL'
            : 'SUMBER UJIAN TIDAK DAPAT DITAMPILKAN'}
        </h2>
        <p className="mt-2.5 max-w-md text-sm leading-relaxed text-slate-600">
          {isGoogleForms
            ? 'Google Form belum dapat dimuat atau memerlukan pengaturan akses login Google. Jangan keluar dari halaman AGS-EXAM-BRO System.'
            : `Platform ujian (${source.providerLabel}) belum dapat dimuat atau tidak mengizinkan mode embed di dalam AGS-EXAM-BRO System. Jangan keluar dari halaman AGS-EXAM-BRO System.`}
        </p>
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-600 sm:text-sm">
          {isGoogleForms ? (
            <>
              Tekan tombol <strong>{source.reloadButtonLabel}</strong> di bawah.
              Jika formulir meminta login akun Google, batas 1 respons, atau
              upload file, segera hubungi pengawas/admin untuk menyesuaikan
              pengaturan Google Form.
            </>
          ) : (
            <>
              Tekan tombol <strong>{source.reloadButtonLabel}</strong> di bawah.
              Jika halaman tetap tidak tampil, hubungi pengawas/panitia untuk
              memastikan sumber ujian mendukung mode Secure Embed/WebView.
            </>
          )}
        </p>
        <button
          type="button"
          data-testid="fallback-reload-form-button"
          onClick={onReloadContent}
          className="mt-6 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-teal-800 whitespace-nowrap"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          {source.reloadButtonLabel}
        </button>
        {iframeReloadCount > 0 && (
          <p className="mt-3 text-xs text-slate-500">
            Muat ulang ujian ({iframeReloadCount}x) · Timer &amp; sesi ujian
            tetap berjalan aman.
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      data-testid="secure-exam-container"
      data-exam-provider={source.provider}
      data-embed-supported="true"
      className="relative h-full w-full"
    >
      {iframeState === 'loading' && (
        <div
          role="status"
          aria-live="polite"
          data-testid="iframe-loading-overlay"
          className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-white/95 px-6 text-center"
        >
          <Loader2
            className="h-8 w-8 animate-spin text-teal-700"
            aria-hidden="true"
          />
          <p className="text-sm font-bold text-slate-800">
            {isGoogleForms
              ? 'Google Form sedang dimuat...'
              : `Halaman ujian (${source.providerLabel}) sedang dimuat...`}
          </p>
          <p className="max-w-sm text-xs leading-relaxed text-slate-500">
            {isGoogleForms
              ? 'Tetap berada di halaman AGS-EXAM-BRO System. Jika formulir meminta login akun Google atau tidak tampil, hubungi pengawas.'
              : 'Tetap berada di halaman AGS-EXAM-BRO System. Jangan berpindah aplikasi selama ujian sedang dimuat.'}
          </p>
        </div>
      )}

      {iframeState === 'timeout' && (
        <div
          role="alert"
          data-testid="iframe-timeout-overlay"
          className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/95 px-6 text-center"
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
            <AlertTriangle className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-lg font-extrabold tracking-normal text-slate-950 sm:text-xl">
            {isGoogleForms ? 'FORM BELUM TAMPIL' : 'SUMBER UJIAN BELUM TAMPIL'}
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600">
            {isGoogleForms
              ? 'Koneksi atau Google Form membutuhkan waktu lebih lama.'
              : `Koneksi atau platform ${source.providerLabel} membutuhkan waktu lebih lama, atau platform menolak tampilan embed.`}
          </p>
          <p className="mt-1 text-sm font-semibold text-slate-800">
            Silakan tekan {source.reloadButtonLabel}.
          </p>
          <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-500">
            {isGoogleForms
              ? 'Info Pengawas/Admin: AGS-EXAM-BRO System tidak membypass autentikasi Google. Pastikan pengaturan Google Form tidak mewajibkan login akun, batas 1 respons, email terverifikasi, atau upload file.'
              : 'Info Pengawas/Admin: AGS-EXAM-BRO System tidak membypass X-Frame-Options/CSP. Pastikan platform ujian mendukung Secure Embed/WebView.'}
          </p>
          <button
            type="button"
            data-testid="timeout-reload-form-button"
            onClick={onReloadContent}
            className="mt-5 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-teal-800 whitespace-nowrap"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            {source.reloadButtonLabel}
          </button>
          {iframeReloadCount > 0 && (
            <p className="mt-3 text-xs text-slate-500">
              Muat ulang ujian ({iframeReloadCount}x) · Timer &amp; sesi ujian
              tetap aman.
            </p>
          )}
        </div>
      )}

      <iframe
        key={iframeReloadKey}
        data-testid="exam-form-iframe"
        data-reload-key={String(iframeReloadKey)}
        data-exam-provider={source.provider}
        src={source.embedUrl}
        title={isGoogleForms ? 'Form Ujian' : `Ujian — ${source.providerLabel}`}
        sandbox={SECURE_EXAM_IFRAME_SANDBOX}
        className="exam-frame"
        referrerPolicy="no-referrer-when-downgrade"
        onLoad={onIframeLoad}
        onError={onIframeError}
      />
    </div>
  );
}
