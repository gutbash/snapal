import { parseAamva, type IdBarcodeData } from "./aamva";

const MAX_SIDE = 3000;
// The decoder only tolerates a few degrees of tilt, and hand-held cards are
// rarely straight, so callers retry with the image rotated a little each way.
export const PHOTO_TILT_ANGLES = [0, 3, -3, 6, -6, 9, -9, 12, -12, 15, -15, 18, -18];
export const LIVE_TILT_ANGLES = [0, 4, -4, 0, 8, -8];

type Reader = typeof import("zxing-wasm/reader");
let readerPromise: Promise<Reader> | null = null;
let canvas: HTMLCanvasElement | null = null;

/** Loads the WebAssembly decoder from this site (never from a CDN). */
function loadReader() {
  readerPromise ??= import("zxing-wasm/reader").then((reader) => {
    reader.prepareZXingModule({
      overrides: {
        locateFile: (path: string, prefix: string) => (path.endsWith(".wasm") ? `/${path}` : prefix + path),
      },
    });
    return reader;
  });
  return readerPromise;
}

/**
 * Looks for a license/ID barcode in one image or video frame, after rotating it
 * by `degrees`. Runs entirely in the browser; the pixels are not kept.
 */
export async function decodeIdBarcode(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  degrees = 0,
): Promise<IdBarcodeData | null> {
  const { readBarcodes } = await loadReader();
  const scale = Math.min(1, MAX_SIDE / Math.max(sourceWidth, sourceHeight));
  const width = Math.round(sourceWidth * scale);
  const height = Math.round(sourceHeight * scale);
  const radians = (degrees * Math.PI) / 180;
  const sin = Math.abs(Math.sin(radians));
  const cos = Math.abs(Math.cos(radians));

  canvas ??= document.createElement("canvas");
  canvas.width = Math.ceil(width * cos + height * sin);
  canvas.height = Math.ceil(width * sin + height * cos);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas is not available");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(radians);
  ctx.drawImage(source, -width / 2, -height / 2, width, height);
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  const results = await readBarcodes(ctx.getImageData(0, 0, canvas.width, canvas.height), {
    formats: ["PDF417"],
    // "Plain" keeps the raw separators; the default renders them as "<LF>" etc.
    textMode: "Plain",
    tryHarder: true,
    tryRotate: true,
    tryDownscale: true,
    maxNumberOfSymbols: 1,
  });
  for (const result of results) {
    const parsed = result.isValid ? parseAamva(result.text) : null;
    if (parsed) return parsed;
  }
  return null;
}

/**
 * Reads the barcode on the back of a driver's license or state ID from a photo.
 * The photo is never uploaded and is discarded afterwards.
 * Returns null if no readable license barcode is found.
 */
export async function scanIdBarcode(file: File): Promise<IdBarcodeData | null> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    for (const degrees of PHOTO_TILT_ANGLES) {
      const data = await decodeIdBarcode(bitmap, bitmap.width, bitmap.height, degrees);
      if (data) return data;
    }
    return null;
  } finally {
    bitmap.close();
  }
}
