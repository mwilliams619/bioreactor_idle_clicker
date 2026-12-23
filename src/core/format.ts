const SUFFIXES = ['', 'K', 'M', 'B', 'T'];

/** 950 → "950", 1234 → "1.23K", 1e15 → "1.00e15". Rounds down, for amounts owned. */
export function formatNumber(value: number): string {
  if (value < 1000) return String(Math.floor(value * 10 + 1e-9) / 10);
  // toExponential gives the exact decimal exponent; log10 can be off by one at powers of ten.
  const exponent = Number(value.toExponential(15).split('e')[1]);
  const group = Math.floor(exponent / 3);
  if (group >= SUFFIXES.length) return `${floorTo(value / 10 ** exponent, 2)}e${exponent}`;
  return floorTo(value / 1000 ** group, 2 - (exponent % 3)) + SUFFIXES[group];
}

/** Like formatNumber but rounds up, so a price never looks affordable early. */
export function formatCost(value: number): string {
  if (value <= 0) return '0';
  const exponent = Number(value.toExponential(15).split('e')[1]);
  const step = value < 1000 ? 0.1 : 10 ** (exponent - 2);
  return formatNumber(Math.ceil(value / step - 1e-9) * step);
}

function floorTo(value: number, decimals: number): string {
  const scale = 10 ** decimals;
  return (Math.floor(value * scale + 1e-9) / scale).toFixed(decimals);
}

/** 7800 → "2 h 10 min". */
export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  if (hours === 0) return `${minutes} min`;
  return minutes % 60 === 0 ? `${hours} h` : `${hours} h ${minutes % 60} min`;
}
