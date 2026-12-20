import type { MapData } from "../world/World";
export function minimap(m: MapData, canvas: HTMLCanvasElement) {
  const c = canvas.getContext("2d")!;
  const roads = new Path2D(),
    water = new Path2D();
  for (const { p } of m.roads) {
    roads.moveTo(...p[0]);
    for (const pt of p) roads.lineTo(...pt);
  }
  for (const poly of m.water)
    for (const ring of poly) {
      water.moveTo(...ring[0]);
      for (const pt of ring) water.lineTo(...pt);
    }
  return (x: number, z: number, yaw: number) => {
    const big = canvas.classList.contains("large"),
      s = big ? 0.14 : 1.55;
    c.fillStyle = "#192733";
    c.fillRect(0, 0, 380, 380);
    c.save();
    c.translate(190, 190);
    c.scale(s, s);
    c.translate(big ? 120 : -x, big ? -300 : -z);
    c.fillStyle = "#287a94";
    c.fill(water, "evenodd");
    c.lineWidth = big ? 6 : 5;
    c.strokeStyle = "#acb6b9";
    c.stroke(roads);
    c.translate(x, z);
    c.scale(1 / s, 1 / s);
    c.rotate(-yaw);
    c.fillStyle = "#ff632d";
    c.strokeStyle = "white";
    c.lineWidth = 3;
    const arrow = new Path2D("M0 -21L14 14L0 8L-14 14Z");
    c.fill(arrow);
    c.stroke(arrow);
    c.restore();
    c.fillStyle = "white";
    c.font = "bold 24px Arial";
    c.fillText("N", 181, 32);
  };
}
