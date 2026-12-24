# Dashboard Klinik Syamsinar

TanStack Start + React + Tailwind, data dari database SIMRS Khanza (`sik`). Panduan UI: `DESIGN.md`.
Package manager: `bun`. Cek: `bun run typecheck`, `bun run test`, `bun run lint`.

## Unduh laporan (Excel & PDF)

- Tersedia di semua topik `/analisis` (tombol di `PageHeader`). Dashboard publik `/` sengaja tidak punya unduhan.
- Alur: `src/lib/report.ts` (`buildReport`) menyusun `Report` dari data yang tampil, lalu dirender oleh `src/lib/export-excel.ts` (.xlsx, satu sheet per tabel) dan `src/lib/export-pdf.ts` (A4 landscape).
- Menambah tabel atau topik baru di halaman: tambahkan juga di `topikTables` pada `report.ts`; kedua format ikut otomatis.
- Nama sheet harus unik, maks 31 karakter, tanpa `[]:*?/\`.
- PDF memotong daftar bernomor ke 50 baris (`PDF_MAX_ROWS`) dan menulis keterangannya; Excel selalu lengkap. Tabel lebar di PDF dipecah per kelompok kolom.
- `write-excel-file`, `jspdf`, `jspdf-autotable` dimuat lewat dynamic import saat tombol diklik; jangan diimpor statis (kecuali `import type`).
- Hitungan yang dipakai halaman dan laporan (`kpiTotals`, `umurPerGender`, `poliKecamatanMatrix`) ada di `src/lib/analisis.ts`; jangan diduplikasi.
