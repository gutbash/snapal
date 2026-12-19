import { parseAamva, type IdBarcodeData } from "./aamva";

const MAX_SIDE = 3000;
let decoderReady = false;
const TILT_ANGLES = [0, 3, -3, 6, -6, 9, -9, 12, -12, 15, -15, 18, -18];

/**
 * Reads the barcode on the back of a driver's license or state ID from a photo.
 * Decoding runs in the browser with a WebAssembly module served from this site;
 * the photo is never uploaded and is discarded afterwards.
 * Returns null if no readable license barcode is found.
 */
export async function scanIdBarcode(file: File): Promise<IdBarcodeData | null> {
  const { prepareZXingModule, readBarcodes } = await import("zxing-wasm/reader");
  if (!decoderReady) {
    // Load the decoder from this site instead of the library's default CDN.
    prepareZXingModule({
      overrides: {
        locateFile: (path: string, prefix: string) => (path.endsWith(".wasm") ? `/${path}` : prefix + path),
      },
    });
    decoderReady = true;
  }

  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Canvas is not available");

    // The decoder only tolerates a few degrees of tilt, and hand-held photos are
    // rarely straight, so retry with the photo rotated a little each way.
    for (const degrees of TILT_ANGLES) {
      const radians = (degrees * Math.PI) / 180;
      const sin = Math.abs(Math.sin(radians));
      const cos = Math.abs(Math.cos(radians));
      canvas.width = Math.ceil(width * cos + height * sin);
      canvas.height = Math.ceil(width * sin + height * cos);
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate(radians);
      ctx.drawImage(bitmap, -width / 2, -height / 2, width, height);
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
    }
    return null;
  } finally {
    bitmap.close();
  }
}
