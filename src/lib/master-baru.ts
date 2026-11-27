import { sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { HttpError } from "@/lib/guard";

type Master = typeof schema.categories | typeof schema.documentTypes | typeof schema.purposes;

/**
 * Pilihan "Lainnya" di form dokumen: nama yang diketik pengguna dipakai bila
 * sudah ada (tanpa beda huruf besar/kecil), atau ditambahkan ke master data.
 * Mengembalikan null bila nama kosong.
 */
export async function cariAtauBuat(tabel: Master, v: unknown): Promise<number | null> {
  const nama = String(v ?? "").trim().replace(/\s+/g, " ");
  if (!nama) return null;
  if (nama.length > 80) throw new HttpError(400, "Nama pilihan lainnya maksimal 80 karakter.");
  const ada = await db.select({ id: tabel.id }).from(tabel).where(sql`lower(${tabel.nama}) = lower(${nama})`).limit(1);
  if (ada[0]) return ada[0].id;
  const [baru] = await db.insert(tabel).values({ nama }).onConflictDoNothing().returning({ id: tabel.id });
  if (baru) return baru.id;
  // Ditambahkan bersamaan oleh pengguna lain.
  const lagi = await db.select({ id: tabel.id }).from(tabel).where(sql`${tabel.nama} = ${nama}`).limit(1);
  return lagi[0]?.id ?? null;
}
