# DESIGN.md — Dashboard Klinik Syamsinar Maros

Spesifikasi redesign UI. Sumber desain: [`docs/design/klinik-dashboard-redesign.pen`](docs/design/klinik-dashboard-redesign.pen) (buka di pen.dev). Preview PNG ada di [`docs/design/`](docs/design/).

> Semua angka di mockup adalah **data contoh**. Struktur, token, dan aturan di dokumen ini yang menjadi acuan implementasi.

---

## 1. Prinsip

1. **Satu fokus per halaman.** Header → filter → KPI strip → chart utama (terbesar) → detail → ringkasan analisis.
2. **Navy sebagai warna dasar**, bukan hijau. Warna kategori hanya dipakai untuk *data*, bukan dekorasi.
3. **Satu warna = satu arti.** BPJS ≠ Laki-laki ≠ Farmasi (dulu ketiganya biru yang sama).
4. **Tanpa kartu berlebihan**: border 1px, radius 12, tanpa shadow (kecuali segmented aktif).
5. **Setiap halaman diakhiri "Hasil analisis singkat"** (4 insight) — lihat §7.
6. Periode berjalan (mis. Mei yang belum selesai) selalu ditandai: bar opacity 55% + label "(berjalan)".

---

## 2. Design tokens

### 2.1 Warna UI (light)

| Token | Hex | Pemakaian |
|---|---|---|
| `--background` (`bg`) | `#F4F5F8` | latar halaman, track bar, tab container |
| `--card` (`surface`) | `#FFFFFF` | kartu, input |
| `--border` | `#E2E5EC` | border kartu, divider tabel |
| `--foreground` (`text`) | `#151A26` | teks utama |
| `--muted-foreground` (`muted`) | `#5E6678` | label, hint, axis |
| `--primary` (`brand`) | `#2F4FA2` | tombol utama, tab/nav aktif, bar ranking, link |
| `--brand-soft` | `#EAEEF8` | kotak insight, mode aktif, icon box |
| `--brand-dark` | `#121B33` | sidebar, baris TOTAL pivot, panel login |
| `--up` | `#0F8A4F` | badge naik (bg `#0F8A4F14`) |
| `--down` | `#C2372F` | badge turun, peringatan (bg `#C2372F14`) |

Sidebar (di atas `brand-dark`): teks `#CBD3E6`, ikon/teks sekunder `#A4B0CC`, label grup `#7D8AA8`, item aktif `#FFFFFF1A`.

### 2.2 Warna data (kategorikal)

| Kategori | Token | Hex |
|---|---|---|
| BPJS | `--chart-bpjs` | `#2563C9` |
| Umum | `--chart-umum` | `#14A37F` |
| InHealth | `--chart-inhealth` | `#E0A000` |
| Asuransi lain / Lainnya | `--chart-asuransi-lain` | `#8A9897` |
| Laki-laki | `--chart-gender-l` | `#3B82C4` |
| Perempuan | `--chart-gender-p` | `#D9577E` |
| SEP kontrol/internal | — | `#9DB8E8` |
| Pembanding tahun lalu | — | `#C4CCDD` |

**Skala sekuensial navy** (farmasi per unit, choropleth, heatmap):
`#1E3470` → `#2F4FA2` → `#6F8BD0` → `#A9BAE4` → `#DCE3F3` (teks putih di 3 tingkat gelap, `#1E3470` di 2 tingkat terang).

Farmasi per unit: Poliklinik `#2F4FA2`, IGD `#6F8BD0`, Rawat inap `#A9BAE4`, Penjualan bebas `#C9D0DF`.

### 2.3 Tipografi

Font: **Plus Jakarta Sans** (Google Fonts), angka `tabular-nums`.

| Peran | Size / weight |
|---|---|
| Judul halaman | 24 / 700, letter-spacing −0.4 |
| Judul kartu | 15 / 700 |
| Nilai KPI | 22–26 / 700, letter-spacing −0.4 |
| Body / baris tabel | 13 / 500 |
| Label, hint | 11–12 / 500, `muted` |
| Header tabel | 10 / 600–700, UPPERCASE, letter-spacing 0.6 |

Format angka selalu `id-ID`: `4.210`, `24,7%`, `−3,2%` (pakai minus sungguhan `−`).

### 2.4 Spasi & bentuk

- Grid 4px. Padding halaman 28×32, gap antar section 20, padding kartu 20, gap isi kartu 16.
- Radius: kartu 12, input/tombol 8, segmented item 6, chip 12 (pill), bar 3–4.
- Sidebar lebar 240, konten fluid (desain di 1440).

### 2.5 Usulan `src/styles.css`

```css
:root {
  --radius: 0.75rem;
  --background: #F4F5F8;
  --foreground: #151A26;
  --card: #FFFFFF;
  --card-foreground: #151A26;
  --primary: #2F4FA2;
  --primary-foreground: #FFFFFF;
  --muted: #F4F5F8;
  --muted-foreground: #5E6678;
  --border: #E2E5EC;
  --input: #E2E5EC;
  --ring: #2F4FA2;
  --brand-soft: #EAEEF8;
  --brand-dark: #121B33;
  --up: #0F8A4F;
  --down: #C2372F;

  --chart-bpjs: #2563C9;
  --chart-umum: #14A37F;
  --chart-inhealth: #E0A000;
  --chart-asuransi-lain: #8A9897;
  --chart-gender-l: #3B82C4;
  --chart-gender-p: #D9577E;
  --seq-1: #1E3470; --seq-2: #2F4FA2; --seq-3: #6F8BD0; --seq-4: #A9BAE4; --seq-5: #DCE3F3;
}
body { font-family: "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif; }
```

Dark mode belum didesain; turunkan dari token di atas (surface `#1A2238`, bg `#0E1424`).

---

## 3. Layout aplikasi

```
┌──────────┬──────────────────────────────────────────────┐
│ Sidebar  │ Page Header  (judul + subjudul periode | aksi)│
│ 240px    │ Filter Panel (khusus halaman Analisis)        │
│ brand-   │ KPI Strip    (5–6 sel, satu kartu, divider)   │
│ dark     │ Row utama    (chart dominan + panel 340–420px)│
│          │ Row detail   (2–3 kartu sama lebar)           │
│          │ [Tabel pivot] (Kunjungan)                     │
│ user ▾   │ Hasil analisis singkat (4 insight)            │
└──────────┴──────────────────────────────────────────────┘
```

**Sidebar** — brand (logo + "Klinik Syamsinar · Maros"), grup *Ringkasan* (Dashboard, Analisis) dan grup *Analisis* (Kunjungan, Demografi, Wilayah, BPJS & Rujukan, Farmasi), kartu user di bawah (avatar, nama, Keluar, toggle tema).

Menggantikan header gradient lama (`dashboard-header.tsx` + header di `routes/analisis.tsx`) → jadikan satu `AppShell` di `__root.tsx`.

---

## 4. Komponen

| Komponen | Spesifikasi |
|---|---|
| **PageHeader** | Judul 24/700 + subjudul 13 `muted` berisi periode & waktu update. Kanan: aksi sekunder (outline) + satu aksi utama `brand`. Halaman analisis: *Unduh PDF* (outline) + *Unduh Excel* (`brand`). |
| **KpiStrip / KpiCell** | Satu kartu, sel `fill`, divider kiri 1px. Label 12 `muted` (opsional dot warna kategori) → nilai + `ChangeBadge` → hint 11. Ganti `kpi-tile.tsx` (kartu terpisah). |
| **ChangeBadge** | pill, `+x,x%` hijau / `−x,x%` merah, bg alpha 8%. |
| **Card** | `surface`, border, radius 12, padding 20. Header: judul 15/700 + sub 12 `muted`; kanan: Tabs / icon button (maximize, download). |
| **Tabs / Segmented** | container `bg` padding 3, item aktif `surface` + shadow 0 1 2 `#151A2614`. |
| **RankList** | rank 11 `muted` · nama · (delta) · nilai bold; di bawahnya track 5px `bg` + bar `brand` proporsional ke nilai teratas. Dipakai: ranking poli, kecamatan, faskes, obat, RS rujukan. |
| **InsightNote** | kotak `brand-soft` radius 8, ikon lightbulb, teks 12 `brand-dark` — 1 kalimat di dalam kartu chart. |
| **AnalysisSummary** | lihat §7. |
| **ModeSwitch** | 2 kartu radio (Horizontal / Vertikal) dengan ikon, judul, dan deskripsi 1 baris. Aktif: border `brand` 1.5, bg `brand-soft`. |
| **Select** | tinggi 36, border, radius 8, ikon depan opsional (search/calendar), chevron. |
| **Chip (Pilih cepat)** | pill, aktif = `brand` solid. |
| **Tabel data** | header 10 UPPERCASE `muted`, baris padding 9–10, divider bawah, angka rata kanan, kolom delta berwarna. |

---

## 5. Halaman

### 5.1 `/` Dashboard Rekap Pasien — `01-dashboard.png`
- Header: segmented **7 hari / 30 hari / Bulan ini**, Muat ulang, Export Excel.
- KPI (5): Kunjungan hari ini · Rawat jalan 30hr · Rawat inap 30hr · Pasien BPJS (%) · Resep terlayani.
- Row 1: **Kunjungan harian per penjamin** (stacked bar 30 hari, tab Semua/Poliklinik/Rawat Inap, legend + total per penjamin) | panel **Hari ini** 340px (Poliklinik, IGD, Rawat inap masuk, Lab, Vaksin, Homecare + badge *Live*).
- Row 2 (3 kolom): **Diagnosa terbanyak** (tab R.Jalan/R.Inap — menggabungkan 2 tabel lama, kode ICD sebagai tag) · **Umur & jenis kelamin** (split bar L/P + piramida) · **Resep per unit** (donut navy + breakdown).
- Analisis singkat.

### 5.2 `/login` — `02-login.png`
Split: panel kiri 560px `brand-dark` (logo, headline "Data kunjungan klinik, dalam satu tempat.", 3 angka ringkas) | form 380px di tengah: judul, alert error, Username, Password (toggle mata), tombol Masuk full-width, link "Kembali ke dashboard publik".

### 5.3 `/analisis` Kunjungan — Horizontal & Vertikal
Filter Panel (satu kartu, 4 bagian):
1. **ModeSwitch** Horizontal / Vertikal.
2. Kontrol periode:
   - *Horizontal*: Per (Bulan/Kuartal/Semester/Tahun) · Rentang (Tanggal/Bulan/Tahun + Dari s.d. Sampai).
   - *Vertikal*: Per · Periode (mis. Maret) · Tahun dari s.d. sampai.
3. Poli (searchable) · Dokter (searchable) · Cara bayar.
4. Strip bawah (bg `#F8F9FB`):
   - *Horizontal*: **Pilih cepat** chips (Bulan ini, 3 bln, 6 bln, tahun…) + "Dibanding: …".
   - *Vertikal*: "Membandingkan" chip tiap tahun + "KPI: Maret 2025 vs Maret 2024".

Konten:
- KPI (6): Total · Rawat jalan · Rawat inap · BPJS · Umum · Bulan/Tahun tertinggi.
- *Horizontal*: **Kunjungan per bulan** grouped bar tahun ini vs tahun lalu (abu `#C4CCDD`). *Vertikal*: **Kunjungan bulan X per tahun** stacked BPJS/Umum/Lainnya, tahun terakhir opacity 100% (lainnya 55%), label total + growth YoY.
- Ranking poli (420px) dengan delta.
- 3 RankList: kecamatan, faskes perujuk, obat.
- **Tabel pivot Poli & Dokter**: kolom = periode (Horizontal: bulan; Vertikal: tahun) + TOTAL, masing-masing sub-kolom **BPJS / UMUM** (warna kategori di header), kolom TOTAL akhir. Baris poli bg `#F6F7FA` + aksen kiri 2px `brand` + chevron buka/tutup; baris dokter indent 32 `muted`; footer TOTAL SELURUHNYA `brand-dark` teks putih. Aksi: *Tutup semua* (unduhan ada di PageHeader). Di bawahnya **Hasil analisis singkat** (dihitung dari tabel).

File: `03-analisis-kunjungan-horizontal.png`, `04-analisis-kunjungan-vertikal.png`.

### 5.4 Demografi — `05-analisis-demografi.png`
KPI: Laki-laki · Perempuan · Rasio P:L · Usia median · Anak <15 · Lansia 65+.
Piramida umur **Rawat jalan** | **Rawat inap** (9 kelompok umur, nilai di ujung bar, insight). Gender per bulan (stacked) | Komposisi gender per poli (split bar % L/P, 460px).

### 5.5 Wilayah — `06-analisis-wilayah.png`
KPI: Kecamatan terlayani · Pasien dari Maros · Luar Maros · Kecamatan teratas · Pertumbuhan tercepat.
**Peta choropleth** dari `src/lib/maros-kecamatan.geo.json` (skala sekuensial 5 tingkat, label nama, tab Jumlah / Per 1.000 penduduk / Pertumbuhan, kecamatan teratas diberi stroke `brand-dark` 2px) | tabel semua kecamatan (420px: swatch, nama, kunjungan, porsi, Δ thn). Heatmap **Poli × Kecamatan** (7×6) | Pasien luar Maros (RankList + insight).

### 5.6 BPJS & Rujukan — `07-analisis-bpjs-rujukan.png`
KPI: SEP terbit · Dari rujukan FKTP · SEP kontrol/internal · Faskes perujuk aktif · Dirujuk ke RS.
SEP per bulan (stacked FKTP `--chart-bpjs` / kontrol `#9DB8E8`) | SEP per poli. Tabel **Faskes perujuk** (search, tag jenis: Puskesmas = `brand-soft`, lainnya = `bg`) | **Dirujuk ke rumah sakit** + insight.

### 5.7 Farmasi — `08-analisis-farmasi.png`
KPI: Item obat keluar · Resep dilayani · Rata-rata item/resep · Penjualan bebas · **Stok menipis** (nilai merah).
Item per bulan stacked per unit | donut porsi unit. 3 RankList: Obat resep rawat jalan · rawat inap · penjualan bebas (tab Item/Resep, link "Lihat 10 besar").
⚠️ "Stok menipis" butuh query stok baru (belum ada di `lib/queries`).

---

## 6. Chart (Recharts)

- Bar: radius atas 3–4, gap antar kategori konsisten; stacked urut dari bawah: kategori terbesar → terkecil.
- Axis 10px `muted`, tanpa gridline vertikal; baseline 1px `border`.
- Legend custom (swatch 10×10 radius 3) di atas plot, bukan di bawah. Tetap gunakan `toggle-legend.tsx` untuk show/hide.
- Donut: `innerRadius` 68%, celah 2° antar segmen, total di tengah.
- Periode berjalan: opacity 0.55.
- Tooltip: bg `brand-dark`, teks putih 12, radius 8.

---

## 7. Hasil analisis singkat (wajib di setiap halaman)

Panel full-width di akhir halaman (Kunjungan: menempel di bawah tabel pivot).

- Container: bg `#F7F8FC`, border, radius 12, padding 20.
- Header: icon box 26px `brand` + ikon `sparkles` putih · "Hasil analisis singkat" 14/700 · kanan: catatan 11 `muted` ("Dihitung otomatis dari … · ikut filter").
- 4 kartu sejajar (`surface`, radius 10, padding 14): ikon + LABEL 10/700 uppercase `brand` (atau `down` untuk peringatan) + 1–2 kalimat 12, line-height 1.5.
- Isi harus **dihitung dari data yang tampil** (ikut filter), bukan teks statis → implementasikan di `src/lib/insight.ts`.

| Halaman | 4 insight |
|---|---|
| Dashboard | Tren harian · Penjamin · Diagnosa teratas · Profil pasien |
| Kunjungan H | Tren (awal→periode lengkap terakhir, puncak) · Poli terbesar + dokter tersibuk · Tumbuh/turun tercepat · Cara bayar (porsi BPJS, poli dengan porsi Umum tertinggi) |
| Kunjungan V | Tren tahunan (total + CAGR) · Poli terbesar · Tumbuh/turun · Pergeseran porsi Umum |
| Demografi | Komposisi P:L · Lansia · Rawat inap · Anak |
| Wilayah | Konsentrasi top-3 · Tumbuh tercepat · Jangkauan rendah ⚠️ · Luar Maros |
| BPJS & Rujukan | Volume SEP · Perujuk utama · Perujuk melemah ⚠️ · Rujukan keluar |
| Farmasi | Volume · Obat kronis · Penjualan bebas · Stok ⚠️ |

Aturan hitung (pivot):
- Periode berjalan dikecualikan dari perbandingan tren.
- Growth = `nilai_akhir / nilai_awal − 1`; CAGR = `(1+growth)^(1/(n−1)) − 1`.
- Tandai ⚠️ (warna `down`) bila growth < 0 atau metrik melewati ambang (stok < minimum, porsi wilayah < 1%).

---

## 8. Pemetaan ke kode

| Desain | File sekarang | Aksi |
|---|---|---|
| Token & font | `src/styles.css` | ganti palet netral → navy (§2.5), tambah Plus Jakarta Sans |
| AppShell + Sidebar | `routes/__root.tsx`, `dashboard-header.tsx`, header di `routes/analisis.tsx` | buat `components/app-shell.tsx`, hapus header gradient |
| KpiStrip | `components/analisis/kpi-tile.tsx` | ubah jadi strip satu kartu |
| Filter Panel + ModeSwitch | `routes/analisis.tsx` (Segmented, Field) | susun ulang 4 bagian (§5.3) |
| Pivot | `analisis-content.tsx` → `PivotView` | styling §5.3 + `AnalysisSummary` di bawahnya |
| Peta | `components/analisis/kecamatan-map.tsx` | skala sekuensial navy + label |
| Insight | `lib/insight.ts`, `insight-box.tsx` | tambah generator 4-insight per halaman |
| Halaman analisis per topik | `analisis-content.tsx` (satu halaman panjang) | pecah jadi route `/analisis/kunjungan`, `/demografi`, `/wilayah`, `/bpjs`, `/farmasi` |
