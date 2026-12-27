import { readFileSync, statSync } from "node:fs";

const json = (path) => JSON.parse(readFileSync("dist" + path, "utf8"));
const world = json("/maps/porto/manifest.json");
const app = json("/manifest.webmanifest");
if (!world.keys?.length || !app.icons?.length) throw Error("Manifesto incompleto");
const files = [
  "/third-party-licenses.md", "/maps/porto/terrain/porto.bin", "/index.html", "/sw.js", "/maps/porto/traffic.json", "/maps/porto/districts.json",
  "/maps/porto/terrain/credits.txt", "/assets/porto/venice.hdr",
  "/falas/jogador-ask.mp3", "/efeitos/sumo.wav", "/guia/16042389.webp",
  ...["asphalt_02", "cobblestone_floor_05", "plastered_wall_02"].flatMap(
    name => ["diff", "nor_gl"].map(type => "/assets/porto/" + name + "_" + type + ".jpg")
  ),
  ...app.icons.map(icon => icon.src),
  ...world.keys.map(key => "/maps/porto/chunks/" + key + ".json"),
];
for (const path of files) {
  const stat = statSync("dist" + path);
  if (!stat.isFile() || !stat.size) throw Error("Ficheiro inválido: " + path);
}
console.log("Distribuição verificada com %d setores.", world.keys.length);
