# Repair Management System – Web

Frontend aplikasi pelaporan kerusakan aset (RMS). Fitur saat ini:

- **Login** (JWT dari API)
- **Dashboard Manajemen SLA** (FR-26): Tambah, Lihat, Ubah, Hapus kebijakan SLA, mengikuti flowchart proses bisnis

Teknologi: Nuxt 4 (SPA), shadcn-vue (reka-ui), Tailwind CSS v4.

Aplikasi ini membutuhkan backend dari repo terpisah **repair-management-system-api** (Express.js + MySQL), yang secara default berjalan di `http://localhost:4000/api/v1`.

```
.
├── app/
│   ├── components/sla/        # SlaFormDialog, SlaDetailDialog, SlaDeleteDialog
│   ├── components/ui/         # komponen shadcn-vue
│   ├── composables/           # useApi, useAuth, useToken
│   ├── layouts/               # default (dashboard), auth (login)
│   ├── middleware/auth.global.ts
│   ├── pages/                 # login.vue, index.vue (Dashboard SLA)
│   ├── types/  utils/
│   └── app.vue
├── docs/laporan/              # laporan final project (HTML Paged.js + PDF)
├── components.json            # konfigurasi shadcn-vue
└── nuxt.config.ts
```

## Prasyarat

- Node.js 20+ (diuji dengan Node 26)
- API **repair-management-system-api** sudah berjalan (lihat README di repo tersebut)

## Cara menjalankan (port 3000)

```bash
cp .env.example .env      # opsional, default API http://localhost:4000/api/v1
npm install
npm run dev
```

Buka http://localhost:3000

Alamat API diatur lewat `NUXT_PUBLIC_API_BASE` di `.env`. Bila frontend dijalankan di alamat lain, tambahkan alamat itu ke `CORS_ORIGIN` di `.env` milik API.

Build produksi:

```bash
npm run build
npm run preview
```

### Akun demo

Password semua akun: `password123`

| Email | Role | Akses SLA |
| --- | --- | --- |
| `pimpinan@rms.test` | Pimpinan (Kepala Unit Sarpras) | Lihat, tambah, ubah, hapus |
| `teknisi@rms.test` | Teknisi | Ditolak (tampil pesan akses ditolak) |
| `pelapor@rms.test` | Pelapor | Ditolak |

## Pemetaan flowchart FR-26 ke aplikasi

| Langkah flowchart | Implementasi |
| --- | --- |
| Sistem memeriksa hak akses → akses ditolak | `GET /access-rights/:userId?module=sla`, halaman menampilkan kartu "Akses ditolak" |
| Sistem menampilkan daftar SLA | Tabel dengan pencarian, filter kategori/prioritas, paginasi |
| **Tambah**: generate kode → cek kode dipakai → generate ulang | `POST /codes` + `GET /slas/codes/:code`, ulang maks. 3x, lalu notifikasi "Generate kode SLA gagal" |
| Batal saat form sudah diisi → "Lanjutkan pengisian?" | Dialog konfirmasi; "Ya" kembali ke form, "Tidak" menutup form |
| Simpan → validasi → data tidak valid kembali ke form | `POST /sla-validation`, pesan error per field |
| Penyimpanan berhasil/gagal | Toast sukses / gagal |
| **Lihat** | Dialog detail (`GET /slas/:slaId`) |
| **Ubah** | Form terisi data lama, alur validasi sama, `PUT /sla-management-process/:slaId` |
| **Hapus**: konfirmasi → validasi relasi → gagal dengan alasan | AlertDialog, `DELETE /sla-management-process/:slaId` (409 bila masih dipakai laporan) |

## Mengunggah ke GitHub

```bash
git init
git add .
git commit -m "Initial commit: RMS Web"
git branch -M main
git remote add origin https://github.com/<username>/repair-management-system.git
git push -u origin main
```

File `.env`, `node_modules/`, `.nuxt/` dan `.output/` sudah diabaikan lewat `.gitignore`.
