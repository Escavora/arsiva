# Pengembangan

## Konfigurasi

Salin [`.env.example`](../.env.example) ke `.env` (berkas `.env` diabaikan git).

| Variabel | Fungsi |
| --- | --- |
| `DATABASE_URL` | Connection string Neon. Pakai yang *pooled*; migrasi otomatis memakai host langsung (tanpa `-pooler`), atau timpa dengan `DATABASE_URL_UNPOOLED` |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Kunci dari dashboard Clerk |
| `NEXT_PUBLIC_APP_URL` | Alamat publik aplikasi, dipakai untuk tautan `/s/<token>` di email |
| `EMAIL_DRIVER` | `resend` atau `log` (cetak ke konsol) |
| `EMAIL_FROM`, `RESEND_API_KEY` | Pengirim dan kunci Resend |
| `CRON_SECRET` | Rahasia untuk memanggil `/api/cron/reminders` |

Dua hal yang perlu diatur di dashboard **Clerk**:

- **Sign-up mode = Restricted** (Configure → Restrictions), agar hanya akun buatan
  Admin yang bisa masuk.
- Untuk akun demo beremail fiktif, matikan *Device Trust* (Protect → Protections);
  kode verifikasi perangkat baru tidak akan pernah sampai ke email fiktif.

`NEXT_PUBLIC_*` tertanam saat build. Setelah mengubahnya, build ulang.

## Akun demo

Dibuat oleh `db:seed`, baik di basis data maupun di Clerk.

| Peran | Email |
| --- | --- |
| Admin | `admin.cop@bri.co.id` |
| Team Member | `sari.melati@bank.co.id` |
| Pembaca | `agus.nugroho@bank.co.id` |

Kata sandi **tidak** dicantumkan di repo. `npm run db:seed` membuat frasa sandi
acak untuk akun yang baru dibuat dan mencetaknya **sekali** di terminal. Untuk
akun demo yang sudah ada, `npm run sandi:demo` menggantinya dengan frasa baru,
mengeluarkan sesi lamanya, lalu mencetaknya sekali. Kata sandi disimpan di Clerk,
bukan di database; panjang minimal 8 karakter.

Di aplikasi, Admin mengelola kata sandi lewat halaman **Kelola Hak Akses**:
pengguna baru mendapat frasa sandi acak, dan ikon kunci di tiap baris Team Member
atau Pembaca mengatur ulang kata sandinya (diketik atau acak) sekaligus
mengeluarkan semua sesinya. Keduanya menampilkan kata sandi sekali saja. Kata
sandi lama tidak bisa dilihat karena Clerk hanya menyimpan hash-nya.

## Perintah

| Perintah | Kegunaan |
| --- | --- |
| `npm run dev` | Server pengembangan |
| `npm run build` / `npm start` | Build dan jalankan produksi (Node) |
| `npm run lint` | ESLint |
| `npm run preview` | Build dengan OpenNext lalu jalankan di runtime Workers lokal |
| `npm run deploy` | Build dengan OpenNext lalu deploy ke Cloudflare |
| `npm run db:generate` | Buat migrasi dari perubahan schema |
| `npm run db:migrate` | Terapkan migrasi ke Neon |
| `npm run db:push` | Dorong schema langsung (hanya untuk pengembangan) |
| `npm run db:seed` | Isi data contoh (idempoten) |
| `npm run db:studio` | Drizzle Studio |
| `npm run db:reset` | **Hapus semua data** di database, migrasi ulang, seed ulang |
| `npm run sandi:demo` | Ganti kata sandi akun demo dengan frasa acak |
| `npm run email:test -- nama@domain.com` | Kirim satu email uji sesuai `EMAIL_DRIVER` |

## Struktur

```
src/
  app/
    (app)/            # halaman ber-sidebar: dashboard, arsip, unggah, pengingat, bagikan, ...
    api/              # API routes — semua bergerbang guard.ts
      documents/ categories/ types/ purposes/ notaris/ schedules/
      shares/ users/ me/ notifications/ laporan/
      cron/reminders/ #   pengingat kedaluwarsa (dilindungi CRON_SECRET)
    s/[token]/        # halaman publik tautan berbagi (tanpa login)
    login/ sso-callback/
  components/arsiva/  # store (klien API), shell (sidebar/topbar), kepala halaman
  components/ui/      # komponen shadcn/ui
  db/                 # schema Drizzle, koneksi Neon, seed
  lib/                # guard, clerk-users, storage (R2), notify (email), dto, helper domain
  middleware.ts       # pengalihan rute belum-masuk (Clerk, edge)
drizzle/              # migrasi SQL (Postgres)
scripts/              # reset-db, sandi demo, uji email
reference/            # PRD dan rancangan visual awal
wrangler.jsonc        # konfigurasi Worker, binding R2 "FILES", jadwal cron
worker.mjs            # worker entry: fetch dari OpenNext + handler scheduled
open-next.config.ts   # konfigurasi adapter OpenNext
```

## Email

Dua driver di [`src/lib/notify.ts`](../src/lib/notify.ts), dipilih lewat `EMAIL_DRIVER`:

| Driver | Kredensial | Kegunaan |
| --- | --- | --- |
| `log` | Tidak ada | Email dicetak ke konsol server — untuk pengembangan |
| `resend` | `RESEND_API_KEY` | Kirim lewat Resend (HTTP API; jalan di Workers) |

Driver SMTP (Nodemailer) sudah dibuang: ia belum tentu berjalan di runtime Workers,
sedangkan Resend memakai `fetch` biasa.

**Batas Resend tanpa domain terverifikasi:** hanya bisa mengirim ke alamat email
pemilik akun Resend, dan `EMAIL_FROM` harus `onboarding@resend.dev`. Untuk
mengirim ke notaris atau rekanan sungguhan, verifikasi domain di
resend.com/domains lalu ubah `EMAIL_FROM` ke alamat domain tersebut.

**Kegagalan email tidak membatalkan aksi.** Bila pengiriman gagal, tautan berbagi
dan pengingat tetap tersimpan, dan antarmuka meminta tautannya disalin manual.

## Catatan pengembangan

- **Windows dengan drive C: penuh:** arahkan folder sementara ke D: agar npm/Node
  tidak menulis ke C:, mis. di PowerShell
  `$env:TEMP='D:\_tmp'; $env:TMP='D:\_tmp'; $env:npm_config_cache='D:\_npmcache'`.
- **Bahasa dan ejaan:** semua teks antarmuka berbahasa Indonesia baku dengan ejaan
  KBBI, mis. "kedaluwarsa" (bukan "kadaluarsa"). Nama kolom database dan properti
  kode lama (`tanggal_kadaluarsa`, `tanggalKadaluarsa`) sengaja tidak diubah agar
  migrasi dan data tetap utuh.
- **Tipografi dan jarak:** ukuran huruf aplikasi memakai empat token (`--t-label`,
  `--t-ket`, `--t-isi`, `--t-bacaan`), dan jarak halaman memakai `--jarak-kepala`,
  `--jarak-blok`, `--pad-kartu` di [`src/app/globals.css`](../src/app/globals.css).
- **Data dimuat bertahap:** `store.tsx` menampilkan tiap bagian begitu tiba dan
  menandainya di `state.siap`; halaman memakai komponen `Memuat` agar data yang
  belum tiba tidak terbaca sebagai arsip kosong. Setelah aksi, hanya data yang
  berubah yang dimuat ulang.
