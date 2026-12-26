import * as T from "three";
type Photo = {
  id: string;
  site: string;
  source: string;
  license: string;
  author: string;
  page: string;
  lat: number | null;
  lon: number | null;
  estimates?: { centralColour: { value: string } };
};
export async function references(
  stone: T.MeshStandardMaterial,
  floor: T.MeshStandardMaterial,
  view: (mode: number) => void,
) {
  const panel = document.createElement("section");
  panel.id = "refs";
  panel.style.cssText =
    "transform:none;position:fixed;right:1vw;top:2vh;z-index:20;background:#10202bf5;color:ivory;padding:14px;width:min(330px,42vw);max-height:94vh;overflow:auto;border-radius:12px;font:14px/1.45 system-ui";
  document.body.append(panel);
  panel.innerHTML = `<style>#refs :is(button,input,select){padding:6px;margin:3px 1px;font:13px system-ui;background:#294653;color:white;border:1px solid #79919a;border-radius:5px;max-width:100%}#refs a{color:#ffd69e}#refs img{max-height:32vh;width:100%;object-fit:contain}#refs pre{position:static;white-space:pre-wrap;overflow-wrap:anywhere;padding:3px;font-size:11px}</style>
 <b>INVICTA · Referências</b> <button id="hideRefs">×</button><div>
 <button id="front">Sé</button> <button id="top">Vista aérea</button> <button id="playView">Voltar</button>
 <br>DGT 2025 · <select id="ortho"><option value="0">Terreno</option><option>256</option><option>512</option><option>1024</option></select>
 <p id="feedback"></p>
 <input placeholder="Pesquisar monumento" id="query"><select id="license"></select><select id="provider"></select>
 <select id="photo"></select><img alt="Referência local" hidden><div id="credit"></div>
 <button id="sample">Testar cor central</button><button id="resetStone">Granito</button>
 <details><summary>Metadados e estimativas</summary><pre></pre></details>
 <details><summary>Sem referência confirmada</summary><input id="building" placeholder="ID OSM"><output></output></details></div>`;
  const el = <E extends HTMLElement = HTMLElement>(s: string) =>
    panel.querySelector<E>(s)!;
  panel.onkeydown = (e) => e.stopPropagation();
  el("#hideRefs").onclick = () => {
    level.value = "0";
    level.dispatchEvent(new Event("change"));
    panel.remove();
  };
  el("#front").onclick = () => view(1);
  el("#top").onclick = () => view(2);
  el("#playView").onclick = () => view(0);
  const status = el("#feedback");
  const level = el<HTMLSelectElement>("#ortho");
  const base = floor.onBeforeCompile;
  let layer: T.CanvasTexture | undefined;
  level.onchange = async () => {
    const n = Number(level.value);
    floor.onBeforeCompile = base;
    floor.customProgramCacheKey = () => "porto-floor";
    floor.needsUpdate = true;
    layer?.dispose();
    status.textContent = "";
    if (!n) return;
    try {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = n * 2;
      const ctx = canvas.getContext("2d")!;
      await Promise.all(
        [-256, 0].flatMap((x) =>
          [0, 256].map(async (z) => {
            const image = new Image();
            image.src = "/__refs/ortho-" + x + "-" + z + "-" + n + ".webp";
            await image.decode();
            ctx.drawImage(image, (x / 256 + 1) * n, (z / 256) * n);
          }),
        ),
      );
      if (+level.value !== n) return;
      layer = new T.CanvasTexture(canvas);
      layer.colorSpace = T.SRGBColorSpace;
      floor.customProgramCacheKey = () => "porto-ortho";
      floor.onBeforeCompile = (shader, renderer) => {
        base.call(floor, shader, renderer);
        shader.uniforms.aerial = { value: layer };
        shader.fragmentShader =
          "uniform sampler2D aerial;\n" +
          shader.fragmentShader.replace(
            "#include <alphamap_fragment>",
            `
 vec2 aerialUv=(loc+vec2(256.,0.))/512.;
 if(all(greaterThanEqual(aerialUv,vec2(0.))) && all(lessThanEqual(aerialUv,vec2(1.))))diffuseColor.rgb=texture2D(aerial,vec2(aerialUv.x,1.-aerialUv.y)).rgb;
 #include <alphamap_fragment>`,
          );
      };
      floor.needsUpdate = true;
      status.textContent = "Direção-Geral do Território · Ortofotos 2025";
      view(2);
    } catch {
      status.textContent = "Execute npm run imagery:orthophotos";
    }
  };
  try {
    const data: Photo[] = await (await fetch("/__refs/catalog.json")).json();
    const photo = el<HTMLSelectElement>("#photo"),
      license = el<HTMLSelectElement>("#license"),
      provider = el<HTMLSelectElement>("#provider"),
      q = el<HTMLInputElement>("#query");
    for (const [select, field] of [
      [license, "license"],
      [provider, "source"],
    ] as const) {
      select.add(new Option(field === "license" ? "Licenças" : "Fontes", ""));
      for (const value of new Set(data.map((r) => r[field])))
        select.add(new Option(value, value));
      select.onchange = filter;
    }
    let current: Photo | undefined;
    function selectPhoto() {
      current = data.find((r) => r.id === photo.value);
      const img = el<HTMLImageElement>("img"),
        credit = el("#credit");
      credit.textContent = current ? "" : "Sem resultados";
      img.hidden = !current;
      el("pre").textContent = JSON.stringify(current ?? {}, null, 2);
      if (!current) return;
      img.src = "/__refs/" + current.id + ".webp";
      credit.textContent =
        [current.author, current.license].filter(Boolean).join(" · ") + " ";
      for (const [text, url] of [
        ["Fonte", current.page],
        [
          "Mapa",
          current.lat != null && current.lon != null
            ? "https://www.openstreetmap.org/?mlat=" +
              current.lat +
              "&mlon=" +
              current.lon
            : "",
        ],
      ]) {
        if (!url.startsWith("https://")) continue;
        const a = document.createElement("a");
        a.textContent = text + " ";
        a.href = url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        credit.append(a);
      }
    }
    function filter() {
      photo.replaceChildren();
      for (const r of data)
        if (
          (!license.value || r.license === license.value) &&
          (!provider.value || r.source === provider.value) &&
          r.site.toLowerCase().includes(q.value.toLowerCase())
        )
          photo.add(new Option(r.site + " · " + r.id, r.id));
      selectPhoto();
    }
    q.oninput = filter;
    photo.onchange = selectPhoto;
    filter();
    el("#sample").onclick = () => {
      if (current?.estimates)
        stone.color.set(current.estimates.centralColour.value);
    };
    el("#resetStone").onclick = () => stone.color.set(0x9d9587);
    const ids: number[][] = await (await fetch("/__refs/missing.json")).json();
    const search = el<HTMLInputElement>("#building");
    function missing() {
      const results = ids.filter((b) => String(b[0]).includes(search.value));
      el("output").textContent =
        results.length +
        " polígonos · ID, x, z · " +
        results.slice(0, 10).join(" / ");
    }
    search.oninput = missing;
    missing();
  } catch {
    status.textContent = "Execute npm run imagery:fetch e imagery:analyze";
  }
}
