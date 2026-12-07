export function round3(n: number): number {
  return Math.round((n + Number.EPSILON * Math.sign(n)) * 1000) / 1000;
}
