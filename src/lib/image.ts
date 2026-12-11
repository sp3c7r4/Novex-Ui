const ALLOWED = ["image/png", "image/jpeg", "image/webp", "image/gif"];
export const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

/* @info - Crops to a square and shrinks to `size`, so the stored logo stays a few KB
   (the mock keeps it in localStorage). SVG is refused on purpose: it can carry script.
   TODO(backend): upload the original to storage and keep a URL instead of a data URL. */
export async function imageToAvatarDataUrl(
  file: File,
  size = 128,
): Promise<string> {
  if (!ALLOWED.includes(file.type)) {
    throw new Error("Use a PNG, JPG, WebP or GIF image.");
  }
  if (file.size > MAX_AVATAR_BYTES) {
    throw new Error("That image is larger than 5 MB.");
  }
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not read that image.");
  context.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    size,
    size,
  );
  bitmap.close();
  return canvas.toDataURL("image/webp", 0.9);
}
