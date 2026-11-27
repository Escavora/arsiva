import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { handle, requireAdmin, HttpError } from "@/lib/guard";
import { gantiSandi } from "@/lib/clerk-users";
import { frasaSandi } from "@/lib/frasa-sandi";

type Ctx = { params: Promise<{ id: string }> };

/**
 * POST /api/users/:id/sandi — Admin mengatur ulang kata sandi Team Member/Pembaca.
 * Body: { password?: string } — kosong = dibuatkan frasa sandi acak.
 *
 * Kata sandi lama tidak bisa dilihat (Clerk hanya menyimpan hash-nya); yang baru
 * dikembalikan sekali di respons ini dan tidak disimpan di database.
 */
export async function POST(req: Request, { params }: Ctx) {
  return handle(async () => {
    const admin = await requireAdmin();
    const { id } = await params;
    const body = await req.json().catch(() => ({}));

    if (id === admin.id) {
      throw new HttpError(400, "Untuk akun Anda sendiri, gunakan halaman Ubah Kata Sandi.");
    }
    const target = await db.query.user.findFirst({ where: eq(schema.user.id, id) });
    if (!target) throw new HttpError(404, "Pengguna tidak ditemukan.");
    if (target.peran === "Admin") {
      throw new HttpError(403, "Kata sandi sesama Admin tidak dapat diatur dari sini.");
    }
    if (!target.clerkId) throw new HttpError(409, "Pengguna ini belum punya akun login.");

    const diketik = String(body.password ?? "").trim();
    if (diketik && diketik.length < 8) throw new HttpError(400, "Kata sandi minimal 8 karakter.");
    const password = diketik || frasaSandi();

    await gantiSandi(target.clerkId, password);
    return { password, nama: target.name };
  });
}
