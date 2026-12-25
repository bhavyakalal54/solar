const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });
const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export const formatDate = (ms) => date.format(ms);
export const isoDate = (ms) => new Date(ms).toISOString().slice(0, 10);
export const formatKm = (km) => `${number.format(km)} km`;

export function formatDistance(km) {
  if (!km) return 'At the centre';
  return km >= 1e9 ? `${(km / 1e9).toFixed(2)} billion km` : `${number.format(km / 1e6)} million km`;
}

export const formatPeriod = (days) =>
  days < 1000 ? `${number.format(days)} Earth days` : `${number.format(days / 365.25)} Earth years`;

export function formatDuration(hours) {
  const size = Math.abs(hours);
  const text = size < 72 ? `${number.format(size)} hours` : `${number.format(size / 24)} Earth days`;
  return hours < 0 ? `${text}, retrograde` : text;
}
