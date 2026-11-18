# ARSIVA — Arsip Dokumen Legal

![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)
![React 19](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white)
![Neon Postgres](https://img.shields.io/badge/Neon-Postgres-00E599?logo=postgresql&logoColor=white)

Aplikasi arsip dokumen legal bank untuk Retail Credit Operation Section, RO BRI
Pekanbaru: unggah hasil scan, kategorikan, pantau masa berlaku dan kedaluwarsa,
kelola jadwal mitra notaris, dan bagikan dokumen ke pihak luar lewat tautan
yang berbatas waktu dan bisa dicabut.

**[Buka aplikasi → arsiva.aliefathallahmohd.workers.dev](https://arsiva.aliefathallahmohd.workers.dev)**

## Fitur

| Halaman | Rute | Untuk apa |
| --- | --- | --- |
| Dashboard | `/dashboard` | Ringkasan status arsip, kepatuhan, jatuh tempo, dan yang perlu ditindaklanjuti |
| Arsip Dokumen | `/arsip`, `/arsip/[id]` | Cari dan saring dokumen; detail, pratinjau berkas, ubah informasi, tandai diproses |
| Unggah Dokumen | `/unggah` | PDF/JPG/PNG/WebP, maksimal 20 MB, dengan jenis, tujuan, kategori, dan tanggal kedaluwarsa |
| Pengingat Kedaluwarsa | `/pengingat` | Dokumen dalam ambang pengingat (30/60/90 hari, per pengguna) |
| Bagikan Dokumen | `/bagikan` | Tautan berbatas waktu (3–30 hari) untuk notaris dan rekanan; dicabut kapan saja |
| Jadwal Notaris | `/notaris` | Mitra notaris dan catatan jadwal kerja samanya |
| Kategori & Jenis | `/kategori` | Master data kategori, jenis, dan tujuan dokumen (Admin) |
| Kelola Hak Akses | `/akses` | Pengguna, peran, dan kewenangan (Admin) |
| Penerima tautan | `/s/[token]` | Halaman publik untuk satu dokumen, tanpa akun |

Status dokumen: **Aman**, **Segera kedaluwarsa**, **Kedaluwarsa**, **Diproses**.
Laporan ringkasan arsip bisa diunduh sebagai CSV dari dashboard.

## Tech Stack

| Lapisan | Teknologi |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Tampilan | Tailwind CSS v4, shadcn/ui (`@base-ui/react`), Phosphor Icons, sonner |
| Autentikasi | Clerk — peran, status aktif, dan batas idle dikelola di server |
| Database | Neon (Postgres) lewat `neon-http` + Drizzle ORM |
| Storage berkas | Cloudflare R2 lewat binding Worker `FILES` (bucket private) |
| Email | Resend (atau `log` untuk pengembangan) + notifikasi in-app |
| Hosting | Cloudflare Workers lewat `@opennextjs/cloudflare`, deploy otomatis dari GitHub |

## Menjalankan di lokal

Butuh akun gratis di Neon dan Clerk. Berkas scan di lokal disimulasikan Wrangler,
jadi tidak butuh akun Cloudflare.

```bash
npm install
cp .env.example .env     # lalu isi nilainya
npm run db:migrate
npm run db:seed          # mencetak kata sandi akun demo sekali di terminal
npm run dev
```

Buka http://localhost:3000, lalu masuk dengan akun demo. Daftar variabel `.env`,
akun demo, dan semua perintah ada di [`docs/PENGEMBANGAN.md`](docs/PENGEMBANGAN.md).

## Dokumentasi

| Dokumen | Isi |
| --- | --- |
| [`docs/PENGEMBANGAN.md`](docs/PENGEMBANGAN.md) | Konfigurasi, akun demo, perintah, struktur folder, email, catatan |
| [`docs/DEPLOY.md`](docs/DEPLOY.md) | Deploy ke Cloudflare Workers dan pengingat terjadwal (cron) |
| [`docs/KEAMANAN.md`](docs/KEAMANAN.md) | Model otorisasi, batas idle, akses berkas, token berbagi |
| [`MIGRASI.md`](MIGRASI.md) | Catatan pemindahan stack dan keputusan teknis |
| [`PRODUCT.md`](PRODUCT.md) | Konteks produk dan pengguna |
| [`reference/Arsiva.md`](reference/Arsiva.md) | PRD; rancangan visual awal di [`reference/Arsiva.html`](reference/Arsiva.html) |

## Status

Semua tahap selesai: tampilan, backend, email, pindah stack, penyempurnaan antarmuka,
pengingat terjadwal, dan deploy produksi (live sejak 11 Okt 2026).

Belum ada tes otomatis. Yang belum dikerjakan:

- Uji di produksi: login sampai dasbor, unggah berkas ke R2, dan login Google.
- Instance produksi Clerk dengan domain sendiri.
- Verifikasi domain di Resend agar bisa mengirim ke penerima mana pun.
- Kata sandi awal pengguna baru masih `arsiva123` bila Admin tidak mengisinya;
  sebaiknya diganti acak per pengguna.
- Verifikasi dua langkah dan audit log persisten.
- Tombol "Lupa kata sandi?" dan "Ingat perangkat ini" di halaman login belum berfungsi.
- `GET /api/documents` mengembalikan semua dokumen tanpa paginasi.
