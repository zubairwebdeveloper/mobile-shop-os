import { deleteObject, getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { getFirebaseStorage } from "@/lib/firebase/client";

export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];

// Client-side check storage.rules jaisa hi hai (asli enforcement rules mein hai).
export function validateAvatar(file) {
  if (!AVATAR_TYPES.includes(file.type)) return "Please choose a JPG, PNG or WebP image.";
  if (file.size >= AVATAR_MAX_BYTES) return "Image must be smaller than 2 MB.";
  return null;
}

export async function uploadAvatar(uid, file) {
  const problem = validateAvatar(file);
  if (problem) throw new Error(problem);
  const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const fileRef = ref(getFirebaseStorage(), `avatars/${uid}/avatar.${ext}`);
  await uploadBytes(fileRef, file, { contentType: file.type });
  return getDownloadURL(fileRef);
}

export async function removeAvatar(uid) {
  await Promise.all(
    ["jpg", "png", "webp"].map((ext) =>
      deleteObject(ref(getFirebaseStorage(), `avatars/${uid}/avatar.${ext}`)).catch(() => {}),
    ),
  );
}
