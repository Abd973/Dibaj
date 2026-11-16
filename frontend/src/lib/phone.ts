/**
 * Egyptian mobile numbers, normalized to the local 11-digit form `01xxxxxxxxx`.
 *
 * Customers type the same number in several shapes: with `+20`, with `0020`,
 * with spaces or dashes, or without the leading `0`. Accepting only exactly 11
 * digits loses real orders (e.g. someone writes `+20` and the number becomes
 * 13 characters). This returns `null` when the result is not a valid Egyptian
 * mobile number, so storage and the database constraint stay strict.
 */
export function normalizeEgyptianPhone(raw: string): string | null {
  // Drop +, spaces, dashes, parentheses and anything else that is not a digit.
  let digits = raw.replace(/\D/g, '');

  // International prefixes: 0020… → 20…, then 20… → the national part.
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (digits.startsWith('20')) {
    digits = digits.slice(2);
  }

  // A number written without its leading zero, e.g. 1012345678.
  if (digits.length === 10 && digits.startsWith('1')) {
    digits = `0${digits}`;
  }

  return /^01\d{9}$/.test(digits) ? digits : null;
}
