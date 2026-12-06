/**
 * Validates whether a digit sequence (13-19 digits) satisfies the Luhn check digit algorithm.
 */
export function isLuhnValid(rawDigits: string): boolean {
  const digits = rawDigits.replace(/[\s-]/g, "");
  if (!/^\d{13,19}$/.test(digits)) {
    return false;
  }

  let sum = 0;
  let shouldDouble = false;

  for (let i = digits.length - 1; i >= 0; i -= 1) {
    const code = digits.charCodeAt(i) - 48;
    if (code < 0 || code > 9) {
      return false;
    }

    let value = code;
    if (shouldDouble) {
      value *= 2;
      if (value > 9) {
        value -= 9;
      }
    }

    sum += value;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}
