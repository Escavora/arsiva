"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  LockKey,
  CheckCircle,
  Minus,
  UserPlus,
  Key,
  PencilSimple,
  X,
  FloppyDisk,
  GoogleLogo,
  ShieldCheck,
  Copy,
} from "@phosphor-icons/react";
import { KepalaHalaman, RONA_HALAMAN } from "@/components/arsiva/kepala";
import { useArsiva, type ApiUser } from "@/components/arsiva/store";
import { useKonfirmasi } from "@/components/arsiva/konfirmasi";
import type { Role } from "@/lib/arsiva";

type Perm = { nama: string; a: boolean; s: boolean; p: boolean };
const MATRIX: Perm[] = [
  { nama: "Melihat arsip dokumen", a: true, s: true, p: true },
  { nama: "Mengunggah dokumen", a: true, s: true, p: false },
  { nama: "Mengubah master data", a: true, s: false, p: false },
  { nama: "Membuat tautan berbagi", a: true, s: true, p: false },
  { nama: "Mencabut akses tautan", a: true, s: true, p: false },
  { nama: "Mengelola hak akses", a: true, s: false, p: false },
];

function PermIcon({ on }: { on: boolean }) {
  return on
    ? <CheckCircle size={15} style={{ color: "var(--color-ok)" }} />
    : <Minus size={15} style={{ color: "var(--color-neutral-700)" }} />;
}

/** Rona per peran (nama variabel CSS): sama di avatar dan di tabel kewenangan. */
const RONA_PERAN: Record<string, { isi: string; teks: string }> = {
  Admin: { isi: "--color-accent-500", teks: "--color-accent-200" },
  "Team Member": { isi: "--kat-toska", teks: "--kat-toska-teks" },
  Pembaca: { isi: "--kat-pasir", teks: "--kat-pasir-teks" },
};

const inisial = (nama: string) =>
  nama.split(/s+/).filter(Boolean).slice(0, 2).map((k) => k[0]?.toUpperCase()).join("");

export default function AksesPage() {
  const router = useRouter();
  const { state, me, isAdmin, setUserPeran, toggleUser, removeUser, addUser, updateUser, resetSandi, say } = useArsiva();
  const { minta, dialog: dialogKonfirmasi } = useKonfirmasi();
  const isStaf = !isAdmin;

  const [nu, setNu] = React.useState<{ nama: string; email: string; unit: string; peran: Role }>({ nama: "", email: "", unit: "", peran: "Team Member" });

  const [editUser, setEditUser] = React.useState<ApiUser | null>(null);
  const [editForm, setEditForm] = React.useState({ nama: "", email: "", unit: "" });
  const [menyimpan, setMenyimpan] = React.useState(false);

  // Atur ulang kata sandi (hanya Team Member & Pembaca). `hasil` = kata sandi baru, tampil sekali.
  const [sandiUser, setSandiUser] = React.useState<ApiUser | null>(null);
  const [sandiBaru, setSandiBaru] = React.useState("");
  const [hasil, setHasil] = React.useState<string | null>(null);
  const [mengatur, setMengatur] = React.useState(false);
  const [tersalin, setTersalin] = React.useState(false);
  const [penggunaBaru, setPenggunaBaru] = React.useState(false);

  const bukaSandi = (u: ApiUser) => {
    setSandiUser(u);
    setPenggunaBaru(false);
    setSandiBaru("");
    setHasil(null);
    setTersalin(false);
  };
  const tutupSandi = () => {
    if (mengatur) return;
    setSandiUser(null);
    setHasil(null);
    setSandiBaru("");
  };
  const aturSandi = async () => {
    if (!sandiUser) return;
    if (sandiBaru.trim() && sandiBaru.trim().length < 8) return say("Kata sandi minimal 8 karakter.");
    setMengatur(true);
    const baru = await resetSandi(sandiUser.id, sandiBaru.trim());
    setMengatur(false);
    if (baru) setHasil(baru);
  };
  const salin = async () => {
    if (!hasil) return;
    try {
      await navigator.clipboard.writeText(hasil);
      setTersalin(true);
    } catch {
      say("Gagal menyalin. Salin kata sandi secara manual.");
    }
  };

  const userCountText = `${state.users.length} pengguna · ${state.users.filter((u) => u.aktif).length} aktif`;

  const tambah = async () => {
    const r = await addUser(nu);
    if (!r) return;
    setNu({ nama: "", email: "", unit: "", peran: "Team Member" });
    // Tampilkan kata sandi awal sekali, memakai dialog yang sama dengan atur ulang.
    setSandiUser(r.user);
    setPenggunaBaru(true);
    setHasil(r.passwordAwal);
    setTersalin(false);
  };

  const bukaEditUser = (u: ApiUser) => {
    setEditUser(u);
    setEditForm({ nama: u.nama, email: u.email, unit: u.unit });
  };

  const simpanEditUser = async () => {
    if (!editUser) return;
    if (!editForm.nama.trim()) return say("Nama pengguna wajib diisi.");
    if (!editForm.email.trim()) return say("Email wajib diisi.");
    setMenyimpan(true);
    const ok = await updateUser(editUser.id, {
      nama: editForm.nama.trim(),
      email: editForm.email.trim(),
      unit: editForm.unit.trim(),
    });
    setMenyimpan(false);
    if (ok) setEditUser(null);
  };

  return (
    <div>
      <KepalaHalaman ikon={ShieldCheck} rona={RONA_HALAMAN.akses} judul="Kelola Hak Akses" ket="Pengguna terdaftar dan kewenangannya atas arsip dokumen." />

      {isStaf && (
        <div style={{ display: "flex", gap: 9, alignItems: "center", padding: "11px 14px", marginBottom: 16, borderRadius: "var(--radius-md)", background: "var(--color-danger-800)", boxShadow: "inset 0 0 0 1px var(--color-danger)", fontSize: "var(--t-ket)" }}>
          <LockKey size={16} style={{ color: "var(--color-danger-100)", flex: "none" }} />
          Halaman ini hanya dapat diubah oleh Admin. Anda melihat dalam mode baca.
        </div>
      )}

      <div className="grid gap-4 items-start grid-cols-1 2xl:grid-cols-[minmax(0,1fr)_minmax(300px,0.4fr)]">
        {/* users */}
        <div className="card elev-sm" style={{ padding: "var(--pad-kartu)", gap: "var(--space-3)" }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <h5 style={{ margin: 0 }}>Pengguna</h5>
            <span className="text-muted" style={{ marginLeft: "auto", fontSize: "var(--t-ket)" }}>{userCountText}</span>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table className="table table-kartu">
              <thead>
                <tr>
                  <th>Nama</th>
                  <th className="hidden xl:table-cell" style={{ width: 112 }}>Unit kerja</th>
                  <th style={{ width: 124 }}>Peran</th>
                  <th style={{ width: 88 }}>Status</th>
                  <th style={{ width: 188 }} />
                </tr>
              </thead>
              <tbody>
                {state.users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 11 }}>
                      {/* avatar inisial berona peran; diredupkan bila akun nonaktif */}
                      <span
                        aria-hidden="true"
                        style={{
                          width: 34, height: 34, flex: "none", borderRadius: "50%", display: "grid", placeItems: "center",
                          fontSize: "var(--t-ket)", fontWeight: 600, letterSpacing: "0.02em",
                          color: `var(${RONA_PERAN[u.peran]?.teks ?? "--color-text"})`,
                          background: `color-mix(in srgb, var(${RONA_PERAN[u.peran]?.isi ?? "--color-neutral-700"}) 24%, var(--color-surface))`,
                          boxShadow: `inset 0 0 0 1px color-mix(in srgb, var(${RONA_PERAN[u.peran]?.isi ?? "--color-neutral-700"}) 50%, transparent)`,
                          opacity: u.aktif ? 1 : 0.45,
                        }}
                      >
                        {inisial(u.nama)}
                      </span>
                      <div style={{ minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, maxWidth: 190 }}>
                        <span style={{ fontSize: "var(--t-isi)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{u.nama}</span>
                        {u.google && (
                          <span
                            role="img"
                            aria-label="Tertaut ke akun Google"
                            title="Tertaut ke akun Google — bisa masuk dengan tombol Google"
                            style={{ flex: "none", display: "inline-grid", placeItems: "center", width: 18, height: 18, borderRadius: 4, background: "var(--color-accent-900)", color: "var(--color-accent-300)" }}
                          >
                            <GoogleLogo size={12} weight="bold" />
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: "var(--t-label)", maxWidth: 170, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "color-mix(in srgb, var(--color-text) 62%, transparent)" }}>{u.email}</div>
                      </div>
                      </div>
                    </td>
                    <td data-label="Unit kerja" className="hidden xl:table-cell" style={{ fontSize: "var(--t-ket)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{u.unit}</td>
                    <td data-label="Peran">
                      <select
                        className="input"
                        aria-label={`Peran ${u.nama}`}
                        value={u.peran}
                        onChange={(e) => void setUserPeran(u.id, e.target.value as Role)}
                        disabled={isStaf}
                        style={{ minHeight: "var(--tinggi-ringkas)", minWidth: 122, fontSize: "var(--t-ket)", padding: "3px 8px" }}
                      >
                        <option>Admin</option>
                        <option>Team Member</option>
                        <option>Pembaca</option>
                      </select>
                    </td>
                    <td data-label="Status"><span className={`tag ${u.aktif ? "tag-ok" : "tag-neutral"}`}>{u.aktif ? "Aktif" : "Nonaktif"}</span></td>
                    <td style={{ textAlign: "right" }}>
                      {isAdmin && (
                        <div style={{ display: "flex", gap: 2, justifyContent: "flex-end" }}>
                          <button type="button" className="btn btn-ghost btn-icon" onClick={() => bukaEditUser(u)} title="Ubah data pengguna" aria-label={`Ubah data ${u.nama}`} style={{ width: 26, height: 26 }}>
                            <PencilSimple size={13} />
                          </button>
                          {u.peran !== "Admin" && u.email !== me.email && (
                            <button type="button" className="btn btn-ghost btn-icon" onClick={() => bukaSandi(u)} title="Atur ulang kata sandi" aria-label={`Atur ulang kata sandi ${u.nama}`} style={{ width: 26, height: 26 }}>
                              <Key size={13} />
                            </button>
                          )}
                          <button type="button" className="btn btn-ghost" onClick={() => void toggleUser(u.id, !u.aktif)} style={{ fontSize: "var(--t-label)" }}>{u.aktif ? "Nonaktifkan" : "Aktifkan"}</button>
                          <button
                            type="button"
                            className="btn btn-ghost"
                            onClick={() => minta({
                              judul: "Hapus pengguna ini?",
                              isi: (
                                <>
                                  Akun <strong style={{ color: "var(--color-text)" }}>{u.nama}</strong> beserta akun login Clerk-nya akan dihapus, sehingga ia tidak bisa masuk lagi. Tindakan ini tidak dapat dibatalkan. Untuk menghentikan akses sementara, gunakan Nonaktifkan.
                                </>
                              ),
                              tombol: "Hapus Pengguna",
                              aksi: () => removeUser(u.id),
                            })}
                            style={{ fontSize: "var(--t-label)", color: "var(--color-danger-text)" }}
                          >
                            Hapus
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ paddingTop: "var(--space-3)", borderTop: "1px solid var(--color-divider)" }}>
            <div style={{ fontSize: "var(--t-label)", letterSpacing: "0.08em", textTransform: "uppercase", color: "color-mix(in srgb, var(--color-text) 62%, transparent)", marginBottom: 10 }}>Tambah pengguna baru</div>
            <div className="grid gap-3 items-end grid-cols-1 sm:grid-cols-2 xl:grid-cols-3">
              <div className="field" style={{ margin: 0 }}><label htmlFor="akses-nama">Nama</label><input id="akses-nama" className="input" placeholder="Nama pegawai" value={nu.nama} onChange={(e) => setNu((v) => ({ ...v, nama: e.target.value }))} /></div>
              <div className="field" style={{ margin: 0 }}><label htmlFor="akses-email-korporat">Email korporat</label><input id="akses-email-korporat" className="input" placeholder="nama@bank.co.id" value={nu.email} onChange={(e) => setNu((v) => ({ ...v, email: e.target.value }))} /></div>
              <div className="field" style={{ margin: 0 }}><label htmlFor="akses-unit-kerja">Unit kerja</label><input id="akses-unit-kerja" className="input" placeholder="mis. Legal Kredit" value={nu.unit} onChange={(e) => setNu((v) => ({ ...v, unit: e.target.value }))} /></div>
              <div className="field" style={{ margin: 0 }}>
                <label htmlFor="akses-peran">Peran</label>
                <select id="akses-peran" className="input" value={nu.peran} onChange={(e) => setNu((v) => ({ ...v, peran: e.target.value as Role }))}>
                  <option>Admin</option>
                  <option>Team Member</option>
                  <option>Pembaca</option>
                </select>
              </div>
              <button type="button" className="btn btn-primary sm:col-span-2 xl:col-span-1 xl:justify-self-start" onClick={() => void tambah()}>
                <UserPlus size={15} />
                Tambah
              </button>
            </div>
          </div>
        </div>

        {/* matrix + session: berdampingan di bawah tabel, bertumpuk di sampingnya pada layar ≥1536px */}
        <div className="grid gap-4 items-start grid-cols-1 lg:grid-cols-2 2xl:grid-cols-1">
          <div className="card elev-sm" style={{ padding: "var(--pad-kartu)", gap: "var(--space-3)" }}>
            <h5 style={{ margin: 0 }}>Kewenangan per peran</h5>
            <div style={{ overflowX: "auto" }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Kewenangan</th>
                    <th style={{ width: 56, color: "var(--color-accent-200)" }}>Admin</th>
                    <th style={{ width: 66, color: "var(--kat-toska-teks)" }}>Tim</th>
                    <th style={{ width: 66, color: "var(--kat-pasir-teks)" }}>Pembaca</th>
                  </tr>
                </thead>
                <tbody>
                  {MATRIX.map((m) => (
                    <tr key={m.nama}>
                      <td style={{ fontSize: "var(--t-ket)" }}>{m.nama}</td>
                      <td><PermIcon on={m.a} /></td>
                      <td><PermIcon on={m.s} /></td>
                      <td><PermIcon on={m.p} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="card elev-sm" style={{ padding: "var(--pad-kartu)", gap: "var(--space-3)" }}>
            <h5 style={{ margin: 0 }}>Keamanan sesi</h5>
            <div style={{ display: "grid", gridTemplateColumns: "1fr auto", rowGap: 11, columnGap: 12, fontSize: "var(--t-ket)", alignItems: "center" }}>
              <span className="text-muted">Sesi login otomatis berakhir</span><span>30 menit</span>
            </div>
            <button type="button" className="btn btn-secondary btn-block" onClick={() => router.push("/sandi")}>
              <Key size={15} />
              Ubah Kata Sandi Saya
            </button>
          </div>
        </div>
      </div>

      {/* Dialog: ubah data pengguna */}
      {editUser && (
        <div className="dialog-backdrop" onClick={() => !menyimpan && setEditUser(null)}>
          <div className="dialog" style={{ width: "min(440px, 100%)" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", alignItems: "center" }}>
              <h5 style={{ margin: 0 }}>Ubah data pengguna</h5>
              <button type="button" className="btn btn-secondary btn-icon" onClick={() => setEditUser(null)} style={{ marginLeft: "auto" }} aria-label="Tutup">
                <X size={16} />
              </button>
            </div>

            <div className="field">
              <label htmlFor="akses-nama-2">Nama</label>
              <input id="akses-nama-2" className="input" value={editForm.nama} onChange={(e) => setEditForm((v) => ({ ...v, nama: e.target.value }))} />
            </div>
            <div className="field">
              <label htmlFor="akses-email-korporat-2">Email korporat</label>
              <input id="akses-email-korporat-2" className="input" type="email" value={editForm.email} onChange={(e) => setEditForm((v) => ({ ...v, email: e.target.value }))} />
            </div>
            <div className="field">
              <label htmlFor="akses-unit-kerja-2">Unit kerja</label>
              <input id="akses-unit-kerja-2" className="input" value={editForm.unit} onChange={(e) => setEditForm((v) => ({ ...v, unit: e.target.value }))} />
            </div>

            {editForm.email.trim().toLowerCase() !== editUser.email && (
              <div style={{ fontSize: "var(--t-label)", color: "color-mix(in srgb, var(--color-text) 62%, transparent)", display: "flex", gap: 7 }}>
                <LockKey size={14} style={{ flex: "none", marginTop: 1 }} />
                <span>Mengubah email berarti pengguna ini akan masuk memakai alamat baru mulai sekarang.</span>
              </div>
            )}

            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 2 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setEditUser(null)} disabled={menyimpan}>Batal</button>
              <button type="button" className="btn btn-primary" onClick={() => void simpanEditUser()} disabled={menyimpan}>
                <FloppyDisk size={15} />
                {menyimpan ? "Menyimpan…" : "Simpan Perubahan"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dialog: atur ulang kata sandi */}
      {sandiUser && (
        <div className="dialog-backdrop" onClick={tutupSandi}>
          <div className="dialog" role="dialog" aria-labelledby="judul-atur-sandi" style={{ width: "min(440px, 100%)" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", alignItems: "center" }}>
              <h5 id="judul-atur-sandi" style={{ margin: 0 }}>{penggunaBaru ? "Pengguna ditambahkan" : "Atur ulang kata sandi"}</h5>
              <button type="button" className="btn btn-secondary btn-icon" onClick={tutupSandi} style={{ marginLeft: "auto" }} aria-label="Tutup">
                <X size={16} />
              </button>
            </div>

            {!hasil ? (
              <>
                <p style={{ margin: 0, fontSize: "var(--t-ket)", color: "color-mix(in srgb, var(--color-text) 72%, transparent)" }}>
                  Kata sandi baru untuk <strong style={{ color: "var(--color-text)" }}>{sandiUser.nama}</strong> ({sandiUser.peran}).
                  Kata sandi lama tidak bisa dilihat karena hanya disimpan dalam bentuk terenkripsi.
                </p>
                <div className="field">
                  <label htmlFor="akses-sandi-baru">Kata sandi baru</label>
                  <input
                    id="akses-sandi-baru" className="input" type="text" autoComplete="off" spellCheck={false}
                    placeholder="Kosongkan untuk dibuatkan acak" value={sandiBaru}
                    onChange={(e) => setSandiBaru(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") void aturSandi(); }}
                  />
                </div>
                <div style={{ fontSize: "var(--t-label)", color: "color-mix(in srgb, var(--color-text) 62%, transparent)", display: "flex", gap: 7 }}>
                  <LockKey size={14} style={{ flex: "none", marginTop: 1 }} />
                  <span>Minimal 8 karakter. Pengguna ini akan dikeluarkan dari semua perangkat dan harus masuk lagi dengan kata sandi baru.</span>
                </div>
                <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 2 }}>
                  <button type="button" className="btn btn-secondary" onClick={tutupSandi} disabled={mengatur}>Batal</button>
                  <button type="button" className="btn btn-primary" onClick={() => void aturSandi()} disabled={mengatur}>
                    <Key size={15} />
                    {mengatur ? "Menyimpan…" : sandiBaru.trim() ? "Simpan Kata Sandi" : "Buat Kata Sandi Acak"}
                  </button>
                </div>
              </>
            ) : (
              <>
                <p style={{ margin: 0, fontSize: "var(--t-ket)", color: "color-mix(in srgb, var(--color-text) 72%, transparent)" }}>
                  {penggunaBaru ? "Kata sandi awal untuk " : "Kata sandi "}
                  <strong style={{ color: "var(--color-text)" }}>{sandiUser.nama}</strong>
                  {penggunaBaru
                    ? `. Sampaikan ke yang bersangkutan bersama emailnya (${sandiUser.email}); ia bisa menggantinya sendiri setelah masuk.`
                    : " sudah diganti. Sampaikan ke yang bersangkutan."}
                </p>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <code style={{ flex: 1, minWidth: 0, padding: "9px 12px", borderRadius: "var(--radius-md)", background: "var(--color-surface-2)", boxShadow: "inset 0 0 0 1px var(--color-divider)", fontSize: "var(--t-isi)", overflowWrap: "anywhere", userSelect: "all" }}>
                    {hasil}
                  </code>
                  <button type="button" className="btn btn-secondary" onClick={() => void salin()}>
                    {tersalin ? <CheckCircle size={15} /> : <Copy size={15} />}
                    {tersalin ? "Tersalin" : "Salin"}
                  </button>
                </div>
                <div style={{ fontSize: "var(--t-label)", color: "color-mix(in srgb, var(--color-text) 62%, transparent)", display: "flex", gap: 7 }}>
                  <LockKey size={14} style={{ flex: "none", marginTop: 1 }} />
                  <span>Kata sandi ini hanya tampil sekali dan tidak disimpan di ARSIVA. Setelah dialog ditutup, Anda tidak bisa melihatnya lagi.</span>
                </div>
                <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 2 }}>
                  <button type="button" className="btn btn-primary" onClick={tutupSandi}>Selesai</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {dialogKonfirmasi}
    </div>
  );
}
