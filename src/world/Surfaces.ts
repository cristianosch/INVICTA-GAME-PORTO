import * as T from "three";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";

// Shared by all streamed sectors. Only the renderer owns these textures.
export const surfaces: Record<string, T.Texture> = {};
export async function preload(
  scene: T.Scene,
  renderer: T.WebGLRenderer,
  bar: HTMLProgressElement,
) {
  const loader = new T.TextureLoader(),
    base = "/assets/porto/";
  const files = [
    "asphalt_02",
    "cobblestone_floor_05",
    "plastered_wall_02",
  ].flatMap((id) => [id + "_diff", id + "_nor_gl"]);
  const label = document.getElementById("location");
  const prior = label?.textContent;
  let count = 0;
  const advance = () => {
    bar.value = 15 + 24 * (++count / 7);
    if (label)
      label.textContent =
        "A preparar materiais e iluminação · " + count + " / 7";
  };
  await Promise.all([
    ...files.map(async (id) => {
      const tex: T.Texture = await loader
        .loadAsync(base + id + ".jpg")
        .catch(() => {
          const grey = id.startsWith("asphalt")
            ? 87
            : id.startsWith("plastered")
              ? 175
              : 120;
          const rgb = id.endsWith("diff")
            ? [grey, grey, grey]
            : [128, 128, 255];
          const fallback = new T.DataTexture(
            new Uint8Array([...rgb, 255]),
            1,
            1,
          );
          fallback.needsUpdate = true;
          return fallback;
        });
      tex.wrapS = tex.wrapT = T.RepeatWrapping;
      if (id.endsWith("diff")) tex.colorSpace = T.SRGBColorSpace;
      tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      if (id.startsWith("plastered")) tex.repeat.setScalar(0.32);
      renderer.initTexture(tex);
      surfaces[id] = tex;
      advance();
    }),
    new HDRLoader()
      .loadAsync(base + "venice.hdr")
      .then((hdr) => {
        hdr.mapping = T.EquirectangularReflectionMapping;
        scene.environment = hdr;
        scene.environmentIntensity = 0.3;
        advance();
      })
      .catch(() => advance()),
  ]);
  if (label) label.textContent = prior ?? "";
}
