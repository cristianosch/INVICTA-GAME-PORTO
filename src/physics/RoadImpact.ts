import type { Point } from "../world/World";

// Distância perpendicular ao eixo prolongado do tabuleiro.
export function bridgeAccess([a, b]: Point[], x: number, z: number) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    l = Math.hypot(dx, dz);
  return (
    Math.abs((x - a[0]) * dz - (z - a[1]) * dx) < 10 * l &&
    Math.abs((x - a[0]) * dx + (z - a[1]) * dz) < 36 * l
  );
}
export function roadImpact(delta: number) {
  return {
    strength: Math.min(1, delta / 12),
    stop: Math.min(3, 0.45 + delta * 0.22),
    fall: delta >= 3,
  };
}
