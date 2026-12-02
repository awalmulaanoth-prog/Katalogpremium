"use client";
import { createClient } from "@/lib/supabase/client";

/** Ubah gambar ke WebP/PNG dengan sisi terpanjang maksimal `maxDim`. Menghemat kuota Storage. */
export async function processImage(
  file: File, maxDim: number, mime: "image/webp" | "image/png" = "image/webp", quality = 0.85,
): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, maxDim / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * scale));
  const h = Math.max(1, Math.round(bmp.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Browser tidak mendukung pemrosesan gambar");
  ctx.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Gagal memproses gambar"))), mime, quality),
  );
}

export async function uploadImage(bucket: string, path: string, blob: Blob): Promise<string> {
  const supabase = createClient();
  const { error } = await supabase.storage.from(bucket).upload(path, blob, {
    contentType: blob.type, upsert: false, cacheControl: "31536000",
  });
  if (error) throw new Error(error.message);
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

export async function removeObjects(bucket: string, paths: string[]) {
  if (!paths.length) return;
  await createClient().storage.from(bucket).remove(paths);
}

export function randomName(ext = "webp") {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
}
