/**
 * Returns the 10 digits of a valid US phone number, or null.
 * Accepts common punctuation and an optional leading +1 / 1.
 */
export function normalizeUSPhone(input: string): string | null {
  if (/[^\d\s().+-]/.test(input)) return null;
  let digits = input.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("1")) digits = digits.slice(1);
  if (digits.length !== 10) return null;

  const area = digits.slice(0, 3);
  const exchange = digits.slice(3, 6);
  // Area codes and exchanges never start with 0 or 1, and are never N11 (411, 911...).
  if (!/^[2-9]/.test(area) || !/^[2-9]/.test(exchange)) return null;
  if (area.endsWith("11") || exchange.endsWith("11")) return null;
  // Placeholder numbers such as 222-222-2222.
  if (/^(\d)\1{9}$/.test(digits)) return null;
  return digits;
}

/** Formats a valid US number as (215) 555-0123. Returns the input unchanged if invalid. */
export function formatUSPhone(input: string): string {
  const digits = normalizeUSPhone(input);
  return digits ? `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}` : input;
}
