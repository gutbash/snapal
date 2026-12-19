/** Details read from the barcode on the back of a US/Canadian driver's license or ID. */
export interface IdBarcodeData {
  firstName?: string;
  lastName?: string;
  /** YYYY-MM-DD */
  dob?: string;
  sex?: "M" | "F";
  /** Street, city and state on one line. */
  address?: string;
  /** 5-digit ZIP */
  zipCode?: string;
}

function parseDate(raw: string): string | undefined {
  const digits = raw.replace(/\D/g, "");
  if (digits.length !== 8) return undefined;
  // Canada writes CCYYMMDD; the US writes MMDDCCYY.
  const yearFirst = /^(19|20)\d\d(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])$/.test(digits);
  const [y, m, d] = yearFirst
    ? [digits.slice(0, 4), digits.slice(4, 6), digits.slice(6, 8)]
    : [digits.slice(4, 8), digits.slice(0, 2), digits.slice(2, 4)];
  if (!/^(19|20)\d\d$/.test(y) || +m < 1 || +m > 12 || +d < 1 || +d > 31) return undefined;
  return `${y}-${m}-${d}`;
}

/**
 * Parses the AAMVA text stored in a license/ID PDF417 barcode.
 * Returns null if the text is not AAMVA data or holds nothing usable.
 */
export function parseAamva(text: string): IdBarcodeData | null {
  if (!/ANSI\s?\d{6}/.test(text) && !text.includes("AAMVA")) return null;

  const fields = new Map<string, string>();
  for (const rawLine of text.split(/[\n\r\x1e\x1c]+/)) {
    let line = rawLine;
    // The first element sits on the header line, right after the "DL"/"ID" subfile marker.
    if (/ANSI|AAMVA/.test(line)) {
      const first = line.match(/(?:DL|ID)(D[A-Z]{2}.*)$/);
      if (!first) continue;
      line = first[1];
    }
    const element = line.match(/^(D[A-Z]{2})(.*)$/);
    if (element && !fields.has(element[1])) fields.set(element[1], element[2].trim());
  }
  const get = (code: string) => {
    const value = fields.get(code);
    return value && !/^(NONE|UNAVL|UNK)$/i.test(value) ? value : undefined;
  };

  let lastName = get("DCS");
  let firstName = (get("DAC") ?? get("DCT"))?.split(/[\s,]+/)[0];
  // Older cards store the whole name as LAST,FIRST,MIDDLE.
  const fullName = get("DAA");
  if (fullName && (!lastName || !firstName)) {
    const parts = fullName.split(",").map((part) => part.trim());
    lastName ??= parts[0] || undefined;
    firstName ??= parts[1]?.split(/\s+/)[0] || undefined;
  }

  const sexCode = get("DBC");
  const sex = sexCode === "1" || sexCode === "M" ? "M" : sexCode === "2" || sexCode === "F" ? "F" : undefined;

  const address = [[get("DAG"), get("DAH")].filter(Boolean).join(" "), get("DAI"), get("DAJ")]
    .filter(Boolean)
    .join(", ");
  const zipCode = get("DAK")?.replace(/\D/g, "").slice(0, 5);

  const data: IdBarcodeData = {
    firstName,
    lastName,
    dob: parseDate(get("DBB") ?? ""),
    sex,
    address: address || undefined,
    zipCode: zipCode?.length === 5 ? zipCode : undefined,
  };
  return Object.values(data).some(Boolean) ? data : null;
}
