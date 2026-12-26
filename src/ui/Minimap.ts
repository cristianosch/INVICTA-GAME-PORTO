import type { MapData } from "../world/World";
export function minimap(
  m: MapData,
  canvas: HTMLCanvasElement,
  sites: Record<string, [number, number]>,
) {
  const blocks = new Image();
  blocks.src = (import.meta.env.VITE_MAP || "/maps/porto") + "/blocks.png";
  const c = canvas.getContext("2d")!;
  const main = new Path2D(),
    roads = new Path2D(),
    water = new Path2D();
  for (const { p, w } of m.roads) {
    if (w > 6) {
      main.moveTo(...p[0]);
      for (const pt of p) main.lineTo(...pt);
    }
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
    c.fillStyle = "#20252b";
    c.fillRect(0, 0, 380, 380);
    c.save();
    c.translate(190, 190);
    c.scale(s, s);
    c.translate(big ? 120 : -x, big ? -300 : -z);
    if (blocks.naturalWidth) c.drawImage(blocks, -1250, -850, 2300, 2300);
    c.fillStyle = "#1a5062";
    c.fill(water, "evenodd");
    c.lineWidth = big ? 6 : 5;
    c.strokeStyle = "#b5ada0";
    c.lineJoin = "round";
    c.stroke(roads);
    c.strokeStyle = "#f1dbad";
    c.lineWidth = big ? 10 : 7;
    c.stroke(main);
    c.lineWidth = big ? 1.8 : 1;
    c.strokeStyle = "#b38842";
    c.stroke(main);
    if (route?.length) {
      c.beginPath();
      c.moveTo(...route[0]);
      for (const pt of route) c.lineTo(...pt);
      c.lineJoin = "round";
      c.lineCap = "round";
      c.strokeStyle = "#062738";
      c.lineWidth = (big ? 6 : 11) / s;
      c.stroke();
      c.strokeStyle = "#eb79ff";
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
        if (!point) continue;
        c.save();
        c.textAlign = key === "clerigos" ? "right" : "left";
        c.lineWidth = 20;
        c.strokeStyle = "#19232c";
        const text = key === "clerigos" ? label + " •" : "• " + label;
        c.strokeText(text, ...point);
        c.fillText(text, ...point);
        c.restore();
      }
    }
    if (sites.home) {
      c.save();
      c.translate(...sites.home);
      c.scale(1 / s, 1 / s);
      c.fillStyle = "#62ffd6";
      c.strokeStyle = "#102535";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(-8, 0);
      c.lineTo(0, -8);
      c.lineTo(8, 0);
      c.lineTo(6, 0);
      c.lineTo(6, 6);
      c.lineTo(-6, 6);
      c.lineTo(-6, 0);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = "#102535";
      c.fillRect(-2, 1, 4, 5);
      if (big) {
        c.textAlign = "right";
        c.font = "bold 11px Arial";
        c.lineWidth = 3;
        c.fillStyle = "#62ffd6";
        c.strokeText("Casa 17", -10, 3);
        c.fillText("Casa 17", -10, 3);
      }
      c.restore();
    }
    if (sites.gaia) {
      const [gx, gz] = sites.gaia;
      c.save();
      c.translate(gx, gz);
      c.scale(1 / s, 1 / s);
      c.fillStyle = "#ffcc72";
      c.strokeStyle = "#16222e";
      c.lineWidth = 2;
      c.beginPath();
      c.arc(0, 0, big ? 6 : 9, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      if (big) {
        c.font = "bold 10px Arial";
        c.strokeText("Loja + oficina", 9, 3);
        c.fillText("Loja + oficina", 9, 3);
      }
      c.restore();
    }
    if (goal) {
      const dx = goal[0] - x,
        dz = goal[1] - z;
      const factor = big ? 1 : Math.min(1, 158 / (s * Math.hypot(dx, dz)));
      c.beginPath();
      c.arc(x + dx * factor, z + dz * factor, 9 / s, 0, Math.PI * 2);
      c.fillStyle = "#eb79ff";
      c.fill();
      c.strokeStyle = "#093c48";
      c.lineWidth = 3 / s;
      c.stroke();
    }
    if (big) {
      c.font = "bold 80px Arial";
      c.fillStyle = "#f1efdf";
      c.shadowColor = "#000";
      c.shadowBlur = 5;
      c.fillText("ALIADOS", -165, -315);
      c.fillText("RIBEIRA", -365, 520);
      c.fillText("GAIA", -350, 1090);
      c.fillText("MIRAGAIA", -970, 210);
      c.fillText("BATALHA", 316, -147);
      c.shadowBlur = 0;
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
