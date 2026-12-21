export function daylight(hour: number) {
  const altitude = Math.sin(((hour - 6) * Math.PI) / 12);
  return Math.min(1, Math.max(0, (altitude + 0.17) * 2.6));
}
export function localTime(hour: number) {
  const minutes = Math.floor(hour * 60) % 1440;
  return [Math.floor(minutes / 60), minutes % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}
