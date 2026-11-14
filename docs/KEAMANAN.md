# Keamanan

- **Peran** (Admin / Team Member / Pembaca), status aktif, dan unit disimpan di
  tabel `user` lokal dan dibaca server pada **setiap request** — tidak pernah dari
  klien. Tidak ada tombol ganti peran; untuk berganti peran, keluar lalu masuk
  sebagai akun lain.
- Setiap API route memanggil `requireUser` / `requireWriter` / `requireAdmin`
  ([`src/lib/guard.ts`](../src/lib/guard.ts)). Pengecekan `isAdmin` di React hanya
  untuk UX (menyembunyikan menu), **bukan** penjaga keamanan.
- [`src/middleware.ts`](../src/middleware.ts) hanya mengalihkan pengunjung yang belum
  masuk ke `/login`. Otorisasi sebenarnya tetap di API route.
- **Batas idle 30 menit** ditegakkan di server: aktivitas dicatat paling sering
  sekali per menit, dan sesi yang diam lebih dari 30 menit dicabut di Clerk lalu
  ditolak (401). Di browser, pengguna yang hanya membaca tidak dianggap idle
  karena ada denyut berkala.
- Berkas scan tidak disajikan sebagai berkas statis, dan bucket R2 bersifat
  private. Aksesnya hanya lewat `/api/documents/[id]/file` (wajib bersesi) atau
  `/s/[token]/file` (memvalidasi token, masa berlaku, dan status pencabutan).
- Token berbagi adalah 256-bit acak (`randomBytes(32)`), tidak bisa ditebak.
- Admin tidak dapat menurunkan peran, menonaktifkan, atau menghapus akunnya sendiri.
- Pengguna yang masih memiliki dokumen tidak bisa dihapus, hanya dinonaktifkan,
  supaya arsip tidak kehilangan jejak kepemilikan.
- **Belum ada:** verifikasi dua langkah dan audit log persisten.
