import "server-only";
import { randomUUID } from "node:crypto";
import { AdminDataError } from "@/lib/admin/errors";
import { getAdminBucket, isAdminConfigured, storageBucketName } from "@/lib/firebase/admin";
import { tdb } from "@/lib/tenant/db";

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

// Content-type par bharosa nahi: file ke asal bytes (magic number) se type pehchante hain.
export function sniffImage(buf) {
  if (buf.length > 12 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: "jpg", type: "image/jpeg" };
  if (buf.length > 12 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: "png", type: "image/png" };
  if (buf.length > 12 && buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP") return { ext: "webp", type: "image/webp" };
  return null;
}

// products/<tenant>/<uuid>.<ext>; public URL Firebase download-token wali (storage rules par nirbhar nahi).
export async function saveProductImage(buf) {
  if (!isAdminConfigured || !storageBucketName) throw new AdminDataError("NOT_CONFIGURED", "Image upload needs a Storage bucket (NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET).");
  if (buf.length === 0 || buf.length > MAX_IMAGE_BYTES) throw new AdminDataError("TOO_LARGE", "Image must be under 2 MB.");
  const kind = sniffImage(buf);
  if (!kind) throw new AdminDataError("BAD_TYPE", "Only JPG, PNG or WebP images are allowed.");
  const db = await tdb();
  const path = `products/${db.id}/${randomUUID()}.${kind.ext}`;
  const token = randomUUID();
  const bucket = getAdminBucket();
  await bucket.file(path).save(buf, {
    resumable: false,
    metadata: { contentType: kind.type, cacheControl: "public, max-age=31536000", metadata: { firebaseStorageDownloadTokens: token } },
  });
  return `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(path)}?alt=media&token=${token}`;
}
