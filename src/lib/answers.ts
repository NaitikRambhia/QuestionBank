/**
 * Numeric answer equivalence for student-produced responses.
 * Accepts decimals, fractions ("3/4", "1 1/2"), and percents? No — SAT SPR
 * answers are exact numeric values; percents are entered as numbers.
 */

export function parseNumeric(input: string): number | null {
  const s = input.trim().replace(/[$,%\s]/g, "");
  if (!s) return null;

  // mixed number: "1 1/2" handled before whitespace strip? we stripped spaces,
  // so handle mixed numbers on the raw trimmed input first.
  const raw = input.trim();
  const mixed = raw.match(/^(-?\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) {
    const sign = mixed[1].startsWith("-") ? -1 : 1;
    const whole = Math.abs(parseInt(mixed[1], 10));
    return sign * (whole + parseInt(mixed[2], 10) / parseInt(mixed[3], 10));
  }

  if (/^[+-]?\d+\/\d+$/.test(s)) {
    const [n, d] = s.split("/").map(Number);
    if (d === 0) return null;
    return n / d;
  }
  if (/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(s)) {
    const v = Number(s);
    return Number.isFinite(v) ? v : null;
  }
  return null;
}

const EPS = 1e-9;

/** True if the student's typed answer matches any accepted answer. */
export function numericAnswerMatches(input: string, accepted: string[]): boolean {
  const v = parseNumeric(input);
  if (v === null) return false;
  return accepted.some((a) => {
    const av = parseNumeric(a);
    return av !== null && Math.abs(v - av) < EPS;
  });
}
