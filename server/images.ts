import { MAX_IMAGE_BYTES } from "@shared/api";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Decodes a base64 upload and works out its type from the bytes, never from what the client claims. */
export function decodeImage(base64: string): { mime: string; data: Buffer } {
  const data = Buffer.from(base64, "base64");
  if (data.length > MAX_IMAGE_BYTES) throw new HttpError(413, "One of the photos is too large");
  const mime =
    data.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) ? "image/jpeg"
    : data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) ? "image/png"
    : data.toString("latin1", 0, 4) === "RIFF" && data.toString("latin1", 8, 12) === "WEBP" ? "image/webp"
    : null;
  if (!mime) throw new HttpError(400, "Photos must be JPEG, PNG or WebP");
  return { mime, data };
}
