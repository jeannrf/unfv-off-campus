/** Uploads are capped at 4 MB by the server; aim a little below. */
const LIMIT_BYTES = 3.6 * 1024 * 1024;
/** Lighter files are sent as they are: reducing them would save no time. */
const LIGHT_BYTES = 0.8 * 1024 * 1024;
/** Enough to read a whole page or a long chat capture; phones take 12 MP and more. */
const MAX_PIXELS = 6_000_000;

/**
 * Makes a heavy photo lighter in the browser, so it uploads several times
 * faster on mobile data. Null when it cannot be made to fit.
 */
export async function shrinkImage(file: File): Promise<File | null> {
  if (file.size <= LIGHT_BYTES) return file;
  const original = file.size <= LIMIT_BYTES ? file : null;
  const canvas = document.createElement("canvas");
  try {
    const bitmap = await createImageBitmap(file);
    // By area, not by side: long chat screenshots must stay readable.
    const scale = Math.min(1, Math.sqrt(MAX_PIXELS / (bitmap.width * bitmap.height)));
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return original;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    for (const quality of [0.85, 0.7, 0.5]) {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
      if (!blob || blob.size > LIMIT_BYTES) continue;
      if (original && blob.size >= original.size) return original;
      return new File([blob], `${file.name.replace(/\.[^.]*$/, "")}.jpg`, { type: "image/jpeg" });
    }
    return original;
  } catch {
    return original; // the server checks it anyway
  } finally {
    canvas.width = canvas.height = 0; // frees the memory at once on phones
  }
}
