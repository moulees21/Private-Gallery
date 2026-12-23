import { getPublicSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/client";
import type { Photo } from "@/lib/types";

const BUCKET = "photos";
const MAX_SIDE = 1600;

/** Resize and re-encode in the browser to save storage. This also drops location data. */
export async function compressImage(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error(`"${file.name}" is not an image this browser can read. Try a JPG or PNG.`);
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const encode = (type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.82));
  let blob = await encode("image/webp");
  // Some browsers silently return PNG when they cannot write WebP.
  if (!blob || blob.type !== "image/webp") blob = await encode("image/jpeg");
  if (!blob) throw new Error(`Could not process "${file.name}".`);
  return blob;
}

/** XHR instead of fetch so we can show real upload progress. */
function uploadWithProgress(path: string, blob: Blob, token: string, onProgress: (f: number) => void) {
  const { url, anonKey } = getPublicSupabaseEnv();
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${url}/storage/v1/object/${BUCKET}/${path}`);
    xhr.setRequestHeader("apikey", anonKey);
    xhr.setRequestHeader("authorization", `Bearer ${token}`);
    xhr.setRequestHeader("content-type", blob.type);
    xhr.setRequestHeader("cache-control", "max-age=3600");
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () =>
      xhr.status < 300 ? resolve() : reject(new Error("Upload was refused. Please try again."));
    xhr.onerror = () => reject(new Error("Upload failed. Check your internet connection."));
    xhr.send(blob);
  });
}

export async function uploadPhoto(
  file: File,
  userId: string,
  folderId: string,
  onProgress: (fraction: number) => void,
) {
  const supabase = createClient();
  const blob = await compressImage(file);
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new Error("Please log in again.");

  const extension = blob.type === "image/webp" ? "webp" : "jpg";
  const path = `${userId}/${folderId}/${crypto.randomUUID()}.${extension}`;
  await uploadWithProgress(path, blob, data.session.access_token, onProgress);

  const { error } = await supabase
    .from("photos")
    .insert({ user_id: userId, folder_id: folderId, storage_path: path });
  if (error) {
    await supabase.storage.from(BUCKET).remove([path]);
    throw new Error("Could not save the photo. Please try again.");
  }
}

/** Loads the signed-in person's photos with notes and short-lived signed URLs. */
export async function fetchPhotos(filter: { folderId?: string; trashed?: boolean } = {}): Promise<Photo[]> {
  const supabase = createClient();
  const rows: Omit<Photo, "url">[] = [];
  for (let from = 0; ; from += 1000) {
    let query = supabase
      .from("photos")
      .select("*, notes(id, photo_id, text, note_date)")
      .order(filter.trashed ? "deleted_at" : "created_at", { ascending: false })
      .order("id")
      .range(from, from + 999);
    query = filter.trashed ? query.not("deleted_at", "is", null) : query.is("deleted_at", null);
    if (filter.folderId) query = query.eq("folder_id", filter.folderId);
    const { data, error } = await query;
    if (error) throw new Error("Could not load your photos.");
    rows.push(...(data as unknown as Omit<Photo, "url">[]));
    if (data.length < 1000) break;
  }
  if (rows.length === 0) return [];

  const { data: signed, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrls(rows.map((r) => r.storage_path), 60 * 60);
  if (error) throw new Error("Could not load your photos.");
  const urls = new Map(signed.map((s) => [s.path, s.signedUrl]));
  return rows.map((r) => ({ ...r, url: urls.get(r.storage_path) ?? "" }));
}

export async function removeFiles(paths: string[]) {
  if (paths.length === 0) return;
  const { error } = await createClient().storage.from(BUCKET).remove(paths);
  if (error) throw new Error("Could not delete the file.");
}

/** Moving to Trash keeps the file and the note, so the photo can come back. */
export async function setTrashed(photo: Photo, trashed: boolean) {
  const { error } = await createClient()
    .from("photos")
    .update({ deleted_at: trashed ? new Date().toISOString() : null })
    .eq("id", photo.id);
  if (error) throw new Error(trashed ? "Could not move the photo to Trash." : "Could not restore the photo.");
}

/** Removes the file and the row for good. The note goes with the row. */
export async function deletePhoto(photo: Photo) {
  await removeFiles([photo.storage_path]);
  const { error } = await createClient().from("photos").delete().eq("id", photo.id);
  if (error) throw new Error("Could not delete the photo.");
}

/** Keeps the user_id/folder_id/filename layout when a photo changes folder. */
export async function movePhoto(photo: Photo, folderId: string) {
  const supabase = createClient();
  const filename = photo.storage_path.split("/").pop();
  const next = `${photo.user_id}/${folderId}/${filename}`;
  const moved = await supabase.storage.from(BUCKET).move(photo.storage_path, next);
  if (moved.error) throw new Error("Could not move the photo.");
  const { error } = await supabase
    .from("photos")
    .update({ folder_id: folderId, storage_path: next })
    .eq("id", photo.id);
  if (error) {
    await supabase.storage.from(BUCKET).move(next, photo.storage_path);
    throw new Error("Could not move the photo.");
  }
}
