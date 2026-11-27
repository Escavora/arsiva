"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ShareNetwork,
  DownloadSimple,
  FileText,
  ArrowsOut,
  Printer,
  PencilSimple,
  CheckSquareOffset,
  LinkSimple,
  Trash,
  FloppyDisk,
  X,
} from "@phosphor-icons/react";
import { useArsiva } from "@/components/arsiva/store";
import { KepalaHalaman, Memuat } from "@/components/arsiva/kepala";
import { LabelKategori, TagKategori } from "@/components/arsiva/warna";
import { useKonfirmasi } from "@/components/arsiva/konfirmasi";
import { fmt, fmtShort, LAIN } from "@/lib/arsiva";

export default function DetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const { allDocs, state, threshold, isAdmin, tandai, updateDoc, removeDoc, say } = useArsiva();

  const id = Number(params.id);
  // Tanpa fallback: id yang tidak ada harus menampilkan "tidak ditemukan", bukan dokumen lain.
  const cur = allDocs.find((d) => d.id === id);
  const ext = cur?.fileName?.split(".").pop()?.toLowerCase() ?? "";
  const jenisBerkas = ext === "pdf" ? "pdf" : ["jpg", "jpeg", "png"].includes(ext) ? "gambar" : null;

  const [editOpen, setEditOpen] = React.useState(false);
  const [sedang, setSedang] = React.useState(false);
  const { minta, dialog: dialogKonfirmasi } = useKonfirmasi();
  const [form, setForm] = React.useState({ nama: "", ket: "", exp: "", categoryId: "", typeId: "", purposeId: "", categoryBaru: "", typeBaru: "", purposeBaru: "" });

  const bukaEdit = () => {
    if (!cur) return;
    setForm({
      nama: cur.n,
      ket: cur.ket ?? "",
      exp: cur.e,
      categoryId: cur.categoryId != null ? String(cur.categoryId) : "",
      typeId: cur.typeId != null ? String(cur.typeId) : "",
      purposeId: cur.purposeId != null ? String(cur.purposeId) : "",
      categoryBaru: "",
      typeBaru: "",
      purposeBaru: "",
    });
    setEditOpen(true);
  };

  const simpanEdit = async () => {
    if (!cur) return;
    if (!form.nama.trim()) return say("Nama dokumen wajib diisi.");
    if (!form.categoryId) return say("Kategori wajib dipilih.");
    if (form.categoryId === LAIN && !form.categoryBaru.trim()) return say("Tulis kategori lainnya.");
    if (!form.typeId) return say("Jenis dokumen wajib dipilih.");
    if (form.typeId === LAIN && !form.typeBaru.trim()) return say("Tulis jenis dokumen lainnya.");
    if (form.purposeId === LAIN && !form.purposeBaru.trim()) return say("Tulis tujuan dokumen lainnya.");
    // "Lainnya" dikirim sebagai nama baru; server menambahkannya ke master data.
    const id = (v: string) => (v && v !== LAIN ? Number(v) : null);
    const baru = (v: string, teks: string) => (v === LAIN ? teks.trim() : undefined);
    setSedang(true);
    const ok = await updateDoc(cur.id, {
      nama: form.nama.trim(),
      ket: form.ket,
      exp: form.exp,
      categoryId: id(form.categoryId),
      typeId: id(form.typeId),
      purposeId: id(form.purposeId),
      categoryBaru: baru(form.categoryId, form.categoryBaru),
      typeBaru: baru(form.typeId, form.typeBaru),
      purposeBaru: baru(form.purposeId, form.purposeBaru),
    });
    setSedang(false);
    if (ok) setEditOpen(false);
  };

  // Tanpa useMemo manual: React Compiler sudah memoisasi, dan hitungannya ringan.
  const curShares = !cur
    ? []
    : state.shares
        .filter((x) => x.documentId === cur.id)
        .map((x) => ({
          ...x,
          expText: fmtShort(x.exp.slice(0, 10)),
          tag:
            x.status === "Aktif" ? "tag-ok" : x.status === "Dicabut" ? "tag-danger" : "tag-neutral",
        }));

  // Ringkasan dari data yang memang tersimpan (bukan catatan aktivitas: audit log belum ada).
  const ringkasan = (() => {
    if (!cur) return [];
    const terakhirDibagi = curShares.reduce<string | null>((m, x) => (!m || x.dibuat > m ? x.dibuat : m), null);
    const ambang = new Date(cur.e + "T00:00:00");
    ambang.setDate(ambang.getDate() - threshold);
    const tglAmbang = `${ambang.getFullYear()}-${String(ambang.getMonth() + 1).padStart(2, "0")}-${String(ambang.getDate()).padStart(2, "0")}`;

    const status =
      cur.status === "Diproses"
        ? { teks: "Ditandai sudah diproses", waktu: "Status saat ini", dot: "var(--color-ok)" }
        : cur.dl < 0
        ? { teks: "Masa berlaku sudah habis", waktu: `Sejak ${cur.expText}`, dot: "var(--color-danger)" }
        : {
            teks: `Ambang pengingat ${threshold} hari`,
            waktu: cur.dl <= threshold ? `Terlewati sejak ${fmt(tglAmbang)}` : `Mulai ${fmt(tglAmbang)}`,
            dot: "var(--color-accent-2)",
          };

    return [
      { teks: `Diunggah oleh ${cur.o}`, waktu: fmt(cur.u), dot: "var(--color-accent)" },
      {
        teks: curShares.length ? `Dibagikan ke ${curShares.length} penerima` : "Belum pernah dibagikan ke pihak eksternal",
        waktu: terakhirDibagi ? `Terakhir ${fmtShort(terakhirDibagi.slice(0, 10))}` : "—",
        dot: "var(--color-neutral-600)",
      },
      status,
    ];
  })();

  // Data belum termuat (mis. akses langsung via URL/refresh) atau id tak ditemukan.
  if (!cur) {
    return (
      <div>
        <button type="button" className="btn btn-ghost" onClick={() => router.push("/arsip")} style={{ marginBottom: 12, fontSize: "var(--t-ket)" }}>
          <ArrowLeft size={14} />
          Kembali ke arsip
        </button>
        <div className="card elev-sm" style={{ padding: "var(--pad-kartu)", textAlign: "center" }}>
          <div className="text-muted" style={{ fontSize: "var(--t-ket)" }}>
            {state.loading ? "Memuat dokumen…" : "Dokumen tidak ditemukan."}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <button type="button" className="btn btn-ghost" onClick={() => router.push("/arsip")} style={{ marginBottom: 12, fontSize: "var(--t-ket)" }}>
        <ArrowLeft size={14} />
        Kembali ke arsip
      </button>

      {/* pita berona status dokumen: keadaannya terbaca sebelum judulnya */}
      <KepalaHalaman
        ikon={FileText}
        rona={
          cur.status === "Diproses" ? "var(--color-ok)"
          : cur.status === "Kedaluwarsa" ? "var(--color-danger)"
          : cur.status === "Segera kedaluwarsa" ? "var(--color-accent-2-500)"
          : "var(--color-accent-500)"
        }
        atas={<><span className={`tag ${cur.tag}`}>{cur.status}</span><TagKategori nama={cur.k} /></>}
        judul={cur.n}
        ket={<>Diunggah {cur.upText} oleh {cur.o} · No. arsip {cur.kode}</>}
        aksi={<>
          {isAdmin && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => minta({
                judul: "Hapus dokumen ini?",
                isi: <><strong style={{ color: "var(--color-text)" }}>{cur.n}</strong> beserta berkas hasil scannya akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.</>,
                tombol: "Hapus Permanen",
                aksi: async () => { if (await removeDoc(cur.id)) router.push("/arsip"); },
              })}
              style={{ color: "var(--color-danger-text)" }}
            >
              <Trash size={16} />
              Hapus
            </button>
          )}
          <Link className="btn btn-secondary" href={`/bagikan?doc=${cur.id}`}>
            <ShareNetwork size={16} />
            Bagikan
          </Link>
          {cur.hasFile ? (
            <a className="btn btn-primary btn-solid" href={`/api/documents/${cur.id}/file?unduh=1`}>
              <DownloadSimple size={16} />
              Unduh Scan
            </a>
          ) : (
            <button type="button" className="btn btn-primary" disabled title="Belum ada berkas scan untuk dokumen ini">
              <DownloadSimple size={16} />
              Unduh Scan
            </button>
          )}
        </>}
      />

      <div className="grid gap-4 items-start grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        {/* preview */}
        <div className="card elev-sm" style={{ padding: "var(--pad-kartu)", gap: "var(--space-3)" }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <h5 style={{ margin: 0 }}>Pratinjau hasil scan</h5>
            <span className="text-muted" style={{ marginLeft: "auto", fontSize: "var(--t-ket)" }}>
              {cur.hasFile ? `${cur.s}${ext ? ` · ${ext.toUpperCase()}` : ""}` : "Belum ada berkas"}
            </span>
          </div>
          <div style={{ borderRadius: "var(--radius-md)", background: "var(--color-surface-2)", boxShadow: "inset 0 0 0 1px var(--color-divider)", height: cur.hasFile && jenisBerkas ? 480 : 352, overflow: "hidden", display: "grid", placeItems: "center", textAlign: "center" }}>
            {cur.hasFile && jenisBerkas === "pdf" ? (
              <iframe
                src={`/api/documents/${cur.id}/file#view=FitH`}
                title={`Pratinjau ${cur.fileName ?? cur.n}`}
                style={{ width: "100%", height: "100%", border: 0, background: "#fff" }}
              />
            ) : cur.hasFile && jenisBerkas === "gambar" ? (
              // Berkas privat lewat endpoint bersesi; next/image tidak bisa mengoptimasinya.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={`/api/documents/${cur.id}/file`}
                alt={`Hasil scan ${cur.n}`}
                style={{ width: "100%", height: "100%", objectFit: "contain" }}
              />
            ) : (
              <div style={{ padding: 20 }}>
                <FileText size={38} style={{ color: "var(--color-neutral-600)", margin: "0 auto" }} />
                <div style={{ fontSize: "var(--t-ket)", marginTop: 10 }}>{cur.hasFile ? cur.fileName : "Belum ada berkas hasil scan"}</div>
                <div className="text-muted" style={{ fontSize: "var(--t-ket)", maxWidth: 300, margin: "4px auto 0" }}>
                  {cur.hasFile
                    ? "Pratinjau tidak tersedia untuk jenis berkas ini. Buka di tab baru untuk melihatnya."
                    : "Dokumen ini tercatat tanpa berkas hasil scan."}
                </div>
              </div>
            )}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            {cur.hasFile ? (
              <a className="btn btn-secondary" href={`/api/documents/${cur.id}/file`} target="_blank" rel="noreferrer" style={{ flex: 1 }}>
                <ArrowsOut size={15} />
                Buka di tab baru
              </a>
            ) : (
              <button type="button" className="btn btn-secondary" disabled style={{ flex: 1 }}>
                <ArrowsOut size={15} />
                Buka di tab baru
              </button>
            )}
            <button
              type="button"
              className="btn btn-secondary"
              disabled={!cur.hasFile}
              onClick={() => {
                // Buka berkas di tab baru lalu coba panggil dialog cetak. Bila
                // browser memblokir print() otomatis pada penampil PDF-nya,
                // berkasnya tetap terbuka dan bisa dicetak manual (Ctrl+P).
                const w = window.open(`/api/documents/${cur.id}/file`, "_blank");
                w?.addEventListener("load", () => {
                  try { w.print(); } catch { /* penampil PDF menolak — cetak manual */ }
                });
              }}
              style={{ flex: 1 }}
            >
              <Printer size={15} />
              Cetak
            </button>
          </div>
        </div>

        {/* info + shares + history */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="card elev-sm" style={{ padding: "var(--pad-kartu)", gap: "var(--space-3)" }}>
            <h5 style={{ margin: 0 }}>Informasi dokumen</h5>
            <div style={{ display: "grid", gridTemplateColumns: "132px 1fr", rowGap: 11, columnGap: 14, fontSize: "var(--t-ket)" }}>
              <div className="text-muted">Jenis dokumen</div><div>{cur.j}</div>
              <div className="text-muted">Tujuan</div><div>{cur.t}</div>
              <div className="text-muted">Kategori</div><div><LabelKategori nama={cur.k} fontSize={13} /></div>
              <div className="text-muted">Tanggal unggah</div><div>{cur.upText}</div>
              <div className="text-muted">Tanggal kedaluwarsa</div><div>{cur.expText} <span className={cur.sisaC === "inherit" ? "text-muted" : undefined} style={cur.sisaC === "inherit" ? undefined : { color: cur.sisaC }}>({cur.sisa})</span></div>
              <div className="text-muted">Ambang pengingat</div><div>{threshold} hari sebelum kedaluwarsa</div>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 2, flexWrap: "wrap" }}>
              <button type="button" className="btn btn-secondary" onClick={bukaEdit}>
                <PencilSimple size={15} />
                Ubah informasi
              </button>
              <button type="button" className="btn btn-secondary" onClick={() => void tandai(cur.id, cur.status !== "Diproses")}>
                <CheckSquareOffset size={15} />
                {cur.status === "Diproses" ? "Batalkan tanda" : "Tandai diproses"}
              </button>
            </div>
          </div>

          <div className="card elev-sm" style={{ padding: "var(--pad-kartu)", gap: "var(--space-3)" }}>
            <div style={{ display: "flex", alignItems: "center" }}>
              <h5 style={{ margin: 0 }}>Tautan berbagi aktif</h5>
              <Link className="btn btn-ghost" href={`/bagikan?doc=${cur.id}`} style={{ marginLeft: "auto", fontSize: "var(--t-ket)" }}>Buat tautan</Link>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {curShares.map((s) => (
                <div key={s.id} style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <LinkSimple size={16} style={{ color: "var(--color-accent-400)", flex: "none" }} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: "var(--t-ket)" }}>{s.email}</div>
                    <div style={{ fontSize: "var(--t-label)", color: "color-mix(in srgb, var(--color-text) 62%, transparent)" }}>{s.tipe} · berlaku s.d. {s.expText}</div>
                  </div>
                  <span className={`tag ${s.tag}`}>{s.status}</span>
                </div>
              ))}
              {!state.siap.shares && <Memuat teks="Memuat tautan…" ringkas />}
              {state.siap.shares && curShares.length === 0 && (
                <div className="text-muted" style={{ fontSize: "var(--t-ket)" }}>Belum ada tautan berbagi untuk dokumen ini.</div>
              )}
            </div>
          </div>

          <div className="card elev-sm" style={{ padding: "var(--pad-kartu)", gap: "var(--space-3)" }}>
            <h5 style={{ margin: 0 }}>Ringkasan status</h5>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {ringkasan.map((h, i) => (
                <div key={i} style={{ display: "flex", gap: 10 }}>
                  <div style={{ flex: "none", width: 8, height: 8, marginTop: 6, borderRadius: "50%", background: h.dot }} />
                  <div>
                    <div style={{ fontSize: "var(--t-ket)" }}>{h.teks}</div>
                    <div style={{ fontSize: "var(--t-label)", color: "color-mix(in srgb, var(--color-text) 62%, transparent)" }}>{h.waktu}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Dialog: ubah informasi dokumen */}
      {editOpen && cur && (
        <div className="dialog-backdrop" onClick={() => !sedang && setEditOpen(false)}>
          <div className="dialog" style={{ width: "min(520px, 100%)" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", alignItems: "center" }}>
              <h5 style={{ margin: 0 }}>Ubah informasi dokumen</h5>
              <button type="button" className="btn btn-secondary btn-icon" onClick={() => setEditOpen(false)} style={{ marginLeft: "auto" }} aria-label="Tutup">
                <X size={16} />
              </button>
            </div>

            <div className="field">
              <label htmlFor="id-nama-dokumen">Nama dokumen</label>
              <input id="id-nama-dokumen" className="input" value={form.nama} onChange={(e) => setForm((v) => ({ ...v, nama: e.target.value }))} />
            </div>
            <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
              <div className="field">
                <label htmlFor="id-jenis-dokumen">Jenis dokumen</label>
                <select id="id-jenis-dokumen" className="input" value={form.typeId} onChange={(e) => setForm((v) => ({ ...v, typeId: e.target.value }))}>
                  <option value="">Pilih jenis…</option>
                  {state.types.map((t) => <option key={t.id} value={String(t.id)}>{t.nama}</option>)}
                  <option value={LAIN}>Lainnya…</option>
                </select>
                {form.typeId === LAIN && (
                  <input className="input" aria-label="Jenis dokumen lainnya" placeholder="Tulis jenis dokumen" maxLength={80} autoFocus
                    value={form.typeBaru} onChange={(e) => setForm((v) => ({ ...v, typeBaru: e.target.value }))} style={{ marginTop: 6 }} />
                )}
              </div>
              <div className="field">
                <label htmlFor="id-tujuan-dokumen">Tujuan dokumen</label>
                <select id="id-tujuan-dokumen" className="input" value={form.purposeId} onChange={(e) => setForm((v) => ({ ...v, purposeId: e.target.value }))}>
                  <option value="">Pilih tujuan…</option>
                  {state.purposes.map((t) => <option key={t.id} value={String(t.id)}>{t.nama}</option>)}
                  <option value={LAIN}>Lainnya…</option>
                </select>
                {form.purposeId === LAIN && (
                  <input className="input" aria-label="Tujuan dokumen lainnya" placeholder="Tulis tujuan dokumen" maxLength={80} autoFocus
                    value={form.purposeBaru} onChange={(e) => setForm((v) => ({ ...v, purposeBaru: e.target.value }))} style={{ marginTop: 6 }} />
                )}
              </div>
              <div className="field">
                <label htmlFor="id-kategori-label">Kategori / label</label>
                <select id="id-kategori-label" className="input" value={form.categoryId} onChange={(e) => setForm((v) => ({ ...v, categoryId: e.target.value }))}>
                  <option value="">Pilih kategori…</option>
                  {state.cats.map((c) => <option key={c.id} value={String(c.id)}>{c.nama}</option>)}
                  <option value={LAIN}>Lainnya…</option>
                </select>
                {form.categoryId === LAIN && (
                  <input className="input" aria-label="Kategori lainnya" placeholder="Tulis kategori" maxLength={80} autoFocus
                    value={form.categoryBaru} onChange={(e) => setForm((v) => ({ ...v, categoryBaru: e.target.value }))} style={{ marginTop: 6 }} />
                )}
              </div>
              <div className="field">
                <label htmlFor="id-tanggal-kedaluwarsa">Tanggal kedaluwarsa</label>
                <input id="id-tanggal-kedaluwarsa" className="input" type="date" value={form.exp} onChange={(e) => setForm((v) => ({ ...v, exp: e.target.value }))} />
              </div>
            </div>
            <div className="field">
              <label htmlFor="id-keterangan-tambahan-opsional">Keterangan tambahan (opsional)</label>
              <textarea id="id-keterangan-tambahan-opsional" className="input" value={form.ket} onChange={(e) => setForm((v) => ({ ...v, ket: e.target.value }))} style={{ minHeight: 64 }} />
            </div>

            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 2 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setEditOpen(false)} disabled={sedang}>Batal</button>
              <button type="button" className="btn btn-primary" onClick={() => void simpanEdit()} disabled={sedang}>
                <FloppyDisk size={15} />
                {sedang ? "Menyimpan…" : "Simpan Perubahan"}
              </button>
            </div>
          </div>
        </div>
      )}

      {dialogKonfirmasi}
    </div>
  );
}
