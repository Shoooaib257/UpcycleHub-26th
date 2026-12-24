import { MAX_IMAGE_BYTES } from "@shared/api";

const MAX_SIDE = 1400;

/** Shrinks a photo in the browser until it fits the upload limit. Re-encoding also drops EXIF, including GPS. */
export async function shrinkPhoto(file: File): Promise<string> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error(`${file.name} could not be read. Use a JPEG, PNG or WebP photo`);
  }
  for (let scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height)); scale > 0.05; scale *= 0.7) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#fff"; // JPEG has no transparency
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.85, 0.7]) {
      const base64 = canvas.toDataURL("image/jpeg", quality).split(",")[1];
      if (base64.length * 0.75 <= MAX_IMAGE_BYTES) return base64;
    }
  }
  throw new Error(`${file.name} is too large`);
}
