# Deploy dan pengingat terjadwal

## Deploy ke Cloudflare Workers

Aplikasi berjalan di **https://arsiva.aliefathallahmohd.workers.dev** (Worker `arsiva`).
Deploy dilakukan **Workers Builds** yang terhubung ke repo GitHub: setiap `git push`
ke `main` otomatis membangun di server Linux Cloudflare lalu men-deploy.

| Pengaturan Workers Builds | Nilai |
| --- | --- |
| Production branch | `main` |
| Build command | `npx opennextjs-cloudflare build` |
| Deploy command | `npx opennextjs-cloudflare deploy` |

Variabel dibagi dua, dan jangan tertukar:

| Jenis | Di mana | Isi |
| --- | --- | --- |
| **Build variables** (tertanam ke kode klien saat build) | Settings → Builds | `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` |
| **Secrets** (dibaca saat Worker berjalan) | Settings → Variables and Secrets, atau `wrangler secret` | `DATABASE_URL`, `CLERK_SECRET_KEY`, `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_DRIVER`, `CRON_SECRET` |

Sumber daya lain di akun Cloudflare: bucket R2 `arsiva-files` (private, binding
`FILES`) dan Cron Trigger `0 1-4 * * *` (terpasang otomatis dari `wrangler.jsonc`).

**Teruji di produksi (11 Okt 2026):** halaman publik dan login tampil, Clerk termuat,
rute privat dialihkan ke `/login`, API tanpa sesi ditolak (401), query ke Neon
berjalan, dan cron mode kering dengan `CRON_SECRET` berhasil. **Belum teruji di
produksi:** login sampai dasbor, unggah berkas ke R2, dan login Google.

Hal yang perlu dijaga agar build Cloudflare tidak gagal:

- **Lockfile dibuat dengan npm 10.9.2.** npm 11 di Windows tidak menulis dependensi
  opsional lintas platform (mis. `@emnapi/*`), sehingga `npm ci` di Linux menolak
  lockfile. Setiap kali dependensi berubah, jalankan
  `npx -y npm@10.9.2 install --package-lock-only` sebelum push, dan cek dengan
  `npx -y npm@10.9.2 ci --dry-run`.
- **Jangan membaca secret saat modul dimuat.** `next build` memuat setiap route,
  sedangkan secret baru ada saat Worker berjalan. Karena itu klien database di
  [`src/db/index.ts`](../src/db/index.ts) dibuat saat query pertama.
- **Clerk masih instance development** (`pk_test`/`sk_test`). Untuk pemakaian
  sungguhan, buat instance produksi (butuh domain sendiri) dan OAuth client Google
  sendiri; di development Clerk memakai kredensial Google bersama.
- **Database produksi = database lokal.** Keduanya memakai Neon yang sama.

Deploy manual dari laptop (`npm run deploy`) tetap mungkin, tapi OpenNext belum
sepenuhnya mendukung Windows; pakai WSL atau andalkan Workers Builds.

Ukuran bundle Worker terakhir terukur sekitar 2,3 MB gzip (batas paket gratis 3 MB).

## Pengingat kedaluwarsa (cron)

`GET /api/cron/reminders` memeriksa dokumen yang masuk ambang pengingat pemiliknya
(`reminder_threshold_days`: 30/60/90 hari), mengirim email dan notifikasi in-app,
lalu mencatat `document_reminders.notified_at` agar **tidak mengirim ganda**.
Endpoint ini mewajibkan header `Authorization: Bearer <CRON_SECRET>`.

**Jadwal otomatis:** Cron Trigger `0 1-4 * * *` (UTC), yaitu tiap jam pukul
08.00–11.00 WIB (`triggers.crons` di [`wrangler.jsonc`](../wrangler.jsonc)). Worker entry
[`worker.mjs`](../worker.mjs) membungkus `.open-next/worker.js` dan menambah handler
`scheduled`, yang memanggil route di atas di dalam worker yang sama (tanpa lewat
jaringan publik).

**Hemat subrequest** (paket gratis Workers: 50 per eksekusi): satu putaran memproses
paling banyak 20 dokumen, yang paling mendesak lebih dulu. Notifikasi in-app dan
jejak pengingat disimpan dalam satu `db.batch` sebelum email dikirim, supaya putaran
yang terputus tidak mengirim ganda. Email diberi jeda ±0,55 detik (batas Resend
gratis 2 permintaan/detik). Sisa dokumen dilanjutkan putaran berikutnya; putaran
tanpa dokumen baru hanya memakai satu query.

Menjalankan manual:

```bash
# rencana saja: dokumen mana yang akan diberi tahu, tanpa kirim/simpan
curl -H "Authorization: Bearer $CRON_SECRET" "http://localhost:3000/api/cron/reminders?kering=1"
# sungguhan
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/reminders
```

Menguji handler `scheduled` di runtime Workers lokal (tanpa efek: `CRON_KERING=1`
membuat putaran hanya menghitung rencana):

```bash
npx opennextjs-cloudflare build
npx wrangler dev --test-scheduled --var CRON_KERING:1
curl "http://localhost:8787/__scheduled?cron=0+1-4+*+*+*"
```

`next dev` mengunci folder `.open-next/assets` (simulasi Cloudflare membacanya),
jadi hentikan server dev sebelum menjalankan `opennextjs-cloudflare build`.
