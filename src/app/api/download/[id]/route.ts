import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) return new NextResponse("Not found", { status: 404 });

  // RLS: pengunjung hanya bisa membaca file milik aplikasi yang published.
  const supabase = await createClient();
  const { data: file } = await supabase
    .from("application_files").select("download_url,application_id").eq("id", id).maybeSingle();
  if (!file || !/^https?:\/\//i.test(file.download_url)) return new NextResponse("Not found", { status: 404 });

  try {
    const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
    const ipHash = createHash("sha256").update(`${process.env.DOWNLOAD_HASH_SALT ?? ""}${ip}`).digest("hex");
    await createAdminClient().rpc("record_download", { p_application_id: file.application_id, p_ip_hash: ipHash });
  } catch {
    // Kegagalan pencatatan tidak boleh menghalangi unduhan.
  }
  return NextResponse.redirect(file.download_url, 302);
}
