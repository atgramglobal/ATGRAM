export const PHOTO_MAX_BYTES = 10 * 1024 * 1024;
const PHOTO_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export function validatePhoto(file: Pick<File, "size" | "type">) {
  if (!PHOTO_TYPES.has(file.type)) throw new Error("Choose a JPEG, PNG or WebP photo.");
  if (!file.size) throw new Error("This photo is empty.");
  if (file.size > PHOTO_MAX_BYTES) throw new Error("Choose a photo smaller than 10MB.");
}

/** Resize before upload and AI analysis to avoid sending full camera originals. */
export async function preparePhoto(file: File): Promise<File> {
  validatePhoto(file);
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 2560 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser could not prepare the photo.");
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (value) => (value ? resolve(value) : reject(new Error("The photo could not be prepared."))),
        "image/webp",
        0.94,
      ),
    );
    return new File([blob], "photo.webp", { type: "image/webp" });
  } finally {
    bitmap.close();
  }
}

export function photoDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === "string"
        ? resolve(reader.result)
        : reject(new Error("The photo could not be read."));
    reader.onerror = () => reject(new Error("The photo could not be read."));
    reader.readAsDataURL(file);
  });
}
