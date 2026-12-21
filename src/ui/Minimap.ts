import type { MapData } from "../world/World";
export function minimap(
  m: MapData,
  canvas: HTMLCanvasElement,
  sites: Record<string, [number, number]>,
) {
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
  return (
    x: number,
    z: number,
    yaw: number,
    goal?: [number, number],
    route?: [number, number][],
  ) => {
    const big = canvas.classList.contains("large"),
      s = big ? 0.14 : 1.55;
    const resolution = big ? 1140 : 380;
    if (canvas.width !== resolution) canvas.width = canvas.height = resolution;
    c.setTransform(resolution / 380, 0, 0, resolution / 380, 0, 0);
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
    if (route?.length) {
      c.beginPath();
      c.moveTo(...route[0]);
      for (const pt of route) c.lineTo(...pt);
      c.lineJoin = "round";
      c.lineCap = "round";
      c.strokeStyle = "#062738";
      c.lineWidth = (big ? 6 : 11) / s;
      c.stroke();
      c.strokeStyle = "#00ffd0";
      c.lineWidth = (big ? 3.5 : 7) / s;
      c.stroke();
    }
    if (big) {
      c.font = "bold 80px Arial";
      c.fillStyle = "#ffdb86";
      for (const [key, label] of [
        ["clerigos", "Clérigos"],
        ["bento", "São Bento"],
        ["se", "Sé"],
      ]) {
        const point = sites[key];
        if (point) c.fillText("• " + label, ...point);
      }
    }
    if (goal) {
      const dx = goal[0] - x,
        dz = goal[1] - z;
      const factor = big ? 1 : Math.min(1, 158 / (s * Math.hypot(dx, dz)));
      c.beginPath();
      c.arc(x + dx * factor, z + dz * factor, 9 / s, 0, Math.PI * 2);
      c.fillStyle = "#49ffe0";
      c.fill();
      c.strokeStyle = "#093c48";
      c.lineWidth = 3 / s;
      c.stroke();
    }
    if (big) {
      c.font = "bold 80px Arial";
      c.fillStyle = "#f1efdf";
      c.fillText("ALIADOS", -165, -315);
      c.fillText("RIBEIRA", -365, 520);
      c.fillText("GAIA", -350, 1020);
    }
    c.translate(x, z);
    c.scale(1 / s, 1 / s);
    if (big) c.scale(0.55, 0.55);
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
    if (big) {
      c.font = "bold 12px Arial";
      c.fillText("Clique numa rua para marcar o destino", 78, 365);
    }
  };
}
