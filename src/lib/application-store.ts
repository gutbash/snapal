/**
 * Holds the finished PDF in memory only, so it can be handed from the wizard
 * to the download page. It is never written to disk, cookies, or web storage,
 * and it is gone as soon as the tab is closed or reloaded.
 */
let generatedPdf: Blob | null = null;

export function setGeneratedPdf(pdf: Blob | null) {
  generatedPdf = pdf;
}

export function getGeneratedPdf() {
  return generatedPdf;
}
