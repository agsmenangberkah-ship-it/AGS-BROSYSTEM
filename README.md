# AGS-EXAM-BRO System
**AGS-Bro System Secure · Secure Examination Gateway**

Aplikasi web statis ringan (React + TypeScript + Vite) untuk membuat **Secure Exam Link** dan **QR Code** ujian berbasis web (Google Form, Microsoft Forms, Web Exam, dan LMS) tanpa database.

## Fitur Utama
- **Landing Page (`/`)**: Identitas **AGS-EXAM-BRO System** / **AGS-Bro System Secure** dan navigasi menuju Panel Admin (`PANITIA / GURU`).
- **Panel Admin (`/admin`)**:
  - Formulir pembuatan ujian (Nama Ujian, Tingkat VII/VIII/IX, Kelas A–K + `PILIH SEMUA`, Jenis Sumber Ujian & Link Ujian dengan `CEK LINK`, Durasi 5–300 menit).
  - Konfigurasi **Mode Keamanan** (opsi keamanan lengkap + batas pelanggaran & tindakan).
  - Enkode konfigurasi ujian ke format URL-safe **Base64URL** (tanpa database).
  - Generate Secure Exam Link otomatis menggunakan `window.location.origin`.
  - Salin link (Clipboard API + fallback), buka link ujian, generate QR Code, unduh PNG QR Code, dan cetak lembar QR (`@media print`).
- **Halaman Siswa (`/exam/:encodedConfig`)**:
  - Bebas navigasi Admin/Home (*Admin panel tidak ditautkan dari halaman ujian siswa*).
  - Welcome screen **AGS-EXAM-BRO System** (5 detik), verifikasi **IDENTITAS PESERTA** (`Nama Lengkap`, `NIS/NISN/NO-PESERTA`, `Kelas` sesuai konfigurasi link), dan sesi sementara di `sessionStorage`.
  - **Exam Mode Fullscreen (`100vw × 100vh`)**: aktivasi Fullscreen API sesuai konfigurasi, container ujian penuh (dengan loading, timeout, & fallback rapi).
  - **Security Engine & Violation Detection (`useExamSecurity`)**: aktif khusus saat `EXAM_STARTED` sesuai kebijakan keamanan global, counter `Pelanggaran: X / Y`, warning suara + getaran + visual overlay, serta timer berbasis timestamp.

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

## Build Produksi (cPanel / Apache)

```bash
npm run build
```

Hasil build statis siap upload berada di folder `dist/` (sudah termasuk file `.htaccess` untuk routing SPA Apache).
