export const MAX_EVENT_PHOTOS = 6;
export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB hard safety ceiling
export const MAX_RAW_INPUT_BYTES = 30 * 1024 * 1024; // 30 MB max raw input before conversion
export const TARGET_PHOTO_BYTES = 220 * 1024; // ~220 KB WebP target for fast WhatsApp loads
export const TARGET_QR_BYTES = 120 * 1024; // ~120 KB WebP target for UPI QR

function canvasToWebpBlob(
  canvas: HTMLCanvasElement,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/webp", quality);
  });
}

async function decodeImageSource(
  file: File,
  maxWidth: number
): Promise<{
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
} | null> {
  if (typeof createImageBitmap === "function") {
    try {
      // Decode once and keep natural aspect ratio, then resize if needed
      const probed = await createImageBitmap(file);
      if (probed.width > maxWidth) {
        const resized = await createImageBitmap(file, {
          resizeWidth: maxWidth,
          resizeQuality: "high",
        });
        probed.close();
        return {
          source: resized,
          width: resized.width,
          height: resized.height,
          cleanup: () => resized.close(),
        };
      }
      return {
        source: probed,
        width: probed.width,
        height: probed.height,
        cleanup: () => probed.close(),
      };
    } catch {
      // Fall through to HTMLImageElement loader
    }
  }

  const loadedImg = await new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(null);
    };
    img.src = objectUrl;
  });

  if (!loadedImg) return null;
  const scale = loadedImg.width > maxWidth ? maxWidth / loadedImg.width : 1;
  return {
    source: loadedImg,
    width: Math.max(1, Math.round(loadedImg.width * scale)),
    height: Math.max(1, Math.round(loadedImg.height * scale)),
    cleanup: () => {},
  };
}

export async function compressImageToWebp(
  file: File,
  options: { maxWidth?: number; quality?: number; targetBytes?: number } = {}
): Promise<File> {
  const maxWidth = options.maxWidth ?? 1080;
  const initialQuality = options.quality ?? 0.82;
  const targetBytes = options.targetBytes ?? TARGET_PHOTO_BYTES;

  if (typeof window === "undefined" || !file.type.startsWith("image/")) {
    return file;
  }

  const decoded = await decodeImageSource(file, maxWidth);
  if (!decoded) return file;

  let width = decoded.width;
  let height = decoded.height;
  const webpName = file.name.replace(/\.[^.]+$/, "") + ".webp";
  let bestBlob: Blob | null = null;

  const qualitySteps = Array.from(
    new Set([initialQuality, 0.72, 0.62, 0.52, 0.42])
  );

  try {
    for (const pass of [0, 1, 2]) {
      if (pass > 0) {
        width = Math.max(1, Math.round(width * 0.78));
        height = Math.max(1, Math.round(height * 0.78));
      }

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return file;

      ctx.drawImage(decoded.source, 0, 0, width, height);

      for (const q of qualitySteps) {
        const blob = await canvasToWebpBlob(canvas, q);
        if (!blob) continue;
        if (!bestBlob || blob.size < bestBlob.size) {
          bestBlob = blob;
        }
        if (blob.size <= targetBytes) {
          return new File([blob], webpName, { type: "image/webp" });
        }
      }
    }
  } finally {
    decoded.cleanup();
  }

  return bestBlob
    ? new File([bestBlob], webpName, { type: "image/webp" })
    : file;
}
