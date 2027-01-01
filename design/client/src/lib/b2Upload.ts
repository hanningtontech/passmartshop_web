/**
 * Picture uploads from the admin. The upload service (media-worker/) checks the admin login
 * and stores the picture plus two small WebP versions for fast pages.
 */
import { auth } from "@/lib/firebase";

const API = (import.meta.env.VITE_MEDIA_API as string | undefined)?.replace(/\/$/, "");

export const isB2Configured = Boolean(API);
export type MediaFolder = "products" | "ads" | "categories";

async function send(path: string, body: Blob): Promise<{ key: string; publicUrl: string }> {
  const user = auth.currentUser;
  if (!user) throw new Error("Please sign in to the admin again.");
  const post = async (fresh: boolean) =>
    fetch(`${API}/upload?${path}`, { method: "POST", headers: { Authorization: `Bearer ${await user.getIdToken(fresh)}`, "Content-Type": body.type }, body });
  let res: Response;
  try {
    res = await post(false);
    if (res.status === 401) res = await post(true);
  } catch {
    throw new Error("The picture could not be sent. Check your internet and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "The picture could not be stored.");
  return data;
}

async function shrink(source: ImageBitmap, side: number, type: string, quality: number): Promise<Blob | null> {
  const scale = Math.min(1, side / Math.max(source.width, source.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));
  canvas.getContext("2d")!.drawImage(source, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, type, quality));
  return blob && blob.type === type ? blob : null;
}

export async function uploadPicture(file: Blob, name: string, folder: MediaFolder = "products"): Promise<string> {
  if (!isB2Configured) throw new Error("Picture uploads are not set up (VITE_MEDIA_API).");
  if (!file.type.startsWith("image/")) throw new Error("Please choose a picture.");
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw new Error("This picture cannot be read. Use JPG, PNG or WebP.");
  // Very large photos straight from a phone are brought down to 2000 px first.
  const big = Math.max(bitmap.width, bitmap.height) > 2000 || file.size > 3_000_000;
  const main = (big && (await shrink(bitmap, 2000, "image/webp", 0.88))) || file;
  const label = main === file ? name : name.replace(/\.[^.]+$/, "") + ".webp";
  const stored = await send(`folder=${folder}&name=${encodeURIComponent(label || "picture")}`, main);
  await Promise.all(
    ([1000, 480] as const).map(async (side) => {
      const small = await shrink(bitmap, side, "image/webp", 0.8);
      // Without the small version the page simply shows the full picture.
      if (small) await send(`thumb=${side}&for=${encodeURIComponent(stored.key)}`, small).catch(() => null);
    })
  );
  return stored.publicUrl;
}

export const uploadFileToB2 = (file: File) => uploadPicture(file, file.name, "products");
