import { nearbyInstances } from "./Visibility";
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import type { MapData, Point } from "./World";
export type Ground = (x: number, z: number) => number;

export function grid(values: Int16Array) {
  const n = 231;
  if (values.length !== n * n) throw Error("Grelha de relevo inválida");
  const mesh = new T.PlaneGeometry(2300, 2300, n - 1, n - 1)
    .rotateX(-Math.PI / 2)
    .translate(-100, 0, 300);
  const p = mesh.getAttribute("position");
  for (let i = 0; i < values.length; i++) p.setY(i, values[i] / 100);
  mesh.computeVertexNormals();
  // PlaneGeometry splits each cell along its south-west to north-east diagonal.
  const height: Ground = (x, z) => {
    const a = T.MathUtils.clamp((x + 1250) / 10, 0, 229.99999),
      b = T.MathUtils.clamp((z + 850) / 10, 0, 229.99999);
    const i = Math.floor(a),
      j = Math.floor(b),
      k = i + j * n,
      u = a - i,
      v = b - j;
    return (
      (u + v <= 1
        ? values[k] * (1 - u - v) + values[k + 1] * u + values[k + n] * v
        : values[k + n + 1] * (u + v - 1) +
          values[k + 1] * (1 - v) +
          values[k + n] * (1 - u)) / 100
    );
  };
  return { mesh, height };
}

function pavement(m: MapData, gardens: Point[][][]) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 4096;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, 4096, 4096);
  ctx.scale(4096 / 2300, 4096 / 2300);
  ctx.translate(1250, 850);
  ctx.fillStyle = "#0000ff";
  for (const polygon of gardens) {
    ctx.beginPath();
    for (const ring of polygon) {
      ctx.moveTo(...ring[0]);
      for (const pt of ring) ctx.lineTo(...pt);
      ctx.closePath();
    }
    ctx.fill("evenodd");
  }
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  for (const layer of [0, 1, 2]) {
    ctx.strokeStyle = ["#ff0000", "#00ff00", "#00ffff"][layer];
    if (layer === 2) ctx.setLineDash([2.5, 4]);
    for (const { w, p } of m.roads) {
      ctx.lineWidth = [w + 2, w, 0.62][layer];
      ctx.beginPath();
      ctx.moveTo(...p[0]);
      for (const pt of p) ctx.lineTo(...pt);
      ctx.stroke();
    }
  }
  const tex = new T.CanvasTexture(canvas);

  tex.minFilter = T.LinearFilter;
  tex.generateMipmaps = false;
  return tex;
}
export async function terrain(
  base: string,
  m: MapData,
  scene: T.Scene,
  physics: R.World,
) {
  const [buffer, trees, gardens] = await Promise.all([
    fetch(base + "/terrain/porto.bin").then((r) => r.arrayBuffer()),
    fetch(base + "/terrain/trees.json").then(
      (r) => r.json() as Promise<[number, number, number?][]>,
    ),
    fetch(base + "/terrain/gardens.json").then((r) => r.json()),
  ]);
  const { mesh, height } = grid(new Int16Array(buffer));
  const floor = new T.Mesh(
    mesh,
    new T.MeshStandardMaterial({ map: pavement(m, gardens) }),
  );
  // Decode pavement, road and marking coverage separately to keep kerbs crisp.
  floor.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      `
    vec3 mask=texture2D(map,vMapUv).rgb;
    vec3 paving=mix(vec3(.53,.46,.37),vec3(.76,.68,.53),smoothstep(.38,.62,mask.r));
    vec2 slab=vMapUv*vec2(3833.,5750.);
    slab.x+=.5*mod(floor(slab.y),2.);
    vec2 edge=abs(fract(slab)-.5);
    float joint=smoothstep(.467,.5,max(edge.x,edge.y));
    float stone=fract(sin(dot(floor(slab),vec2(12.98,57.44)))*763.54);
    paving*=mix(1.,.88+.20*stone-.26*joint,1.-smoothstep(.15,.55,length(fwidth(slab))));
    paving*=1.-.33*smoothstep(.07,.38,mask.g);
    paving=mix(paving,vec3(.105,.26,.068),smoothstep(.2,.8,mask.b)*(1.-mask.g));
    vec3 asphalt=mix(vec3(.072,.081,.099),vec3(.85,.76,.53),smoothstep(.40,.58,mask.b));
    vec2 grain=floor(vMapUv*46000.);
    float speck=fract(sin(dot(grain,vec2(12.9898,78.233)))*43758.5453);
    diffuseColor.rgb*=mix(paving,asphalt,smoothstep(.43,.57,mask.g))*(.91+.18*speck);
    `,
    );
  };
  floor.receiveShadow = true;
  scene.add(floor);
  const floorCollider = physics.createCollider(
    R.ColliderDesc.trimesh(
      new Float32Array(mesh.getAttribute("position").array),
      new Uint32Array(mesh.index!.array),
      R.TriMeshFlags.FIX_INTERNAL_EDGES,
    ).setFriction(0),
  );
  const trunk = new T.InstancedMesh(
    new T.CylinderGeometry(0.13, 0.25, 4, 6),
    new T.MeshStandardMaterial({ color: "#664732" }),
    trees.length,
  );
  const crown = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshStandardMaterial({ flatShading: true }),
    trees.length,
  );
  trees.forEach(([x, z, k], i) => {
    const y = height(x, z),
      s = 1.6 + (i % 7) * 0.17;
    trunk.setMatrixAt(i, new T.Matrix4().makeTranslation(x, y + 1.9, z));
    crown.setMatrixAt(
      i,
      new T.Matrix4()
        .makeScale(s, s * (k === 1 ? 0.59 : k === 2 ? 1.95 : 1.25), s)
        .setPosition(x, y + 4.4, z),
    );
    crown.setColorAt(
      i,
      new T.Color(
        k === 2 ? "#225447" : ["#638452", "#587949", "#788d41"][i % 3],
      ),
    );
  });
  trunk.castShadow = crown.castShadow = true;
  scene.add(trunk, crown);
  const nearbyTrees = [trunk, crown].map(nearbyInstances);
  return {
    height,
    floorCollider,
    updateTrees(x: number, z: number, radius: number) {
      nearbyTrees.forEach((update) => update(x, z, radius));
    },
  };
}

export function monuments(
  scene: T.Scene,
  ground: Ground,
  points: Record<string, Point>,
) {
  const stone = new T.MeshStandardMaterial({ color: "#aa9580" }),
    trim = new T.MeshStandardMaterial({ color: "#e4ceaa" }),
    slate = new T.MeshStandardMaterial({ color: "#384653" });
  for (const [name, [x, z]] of Object.entries(points)) {
    if (name === "bento") continue;
    const tower = name === "clerigos";
    for (const offset of tower ? [0] : [-10, 10]) {
      const group = new T.Group();
      group.position.set(x + (tower ? 0 : -14), ground(x, z), z + offset);
      const levels = tower ? 5 : 3;
      for (let i = 0; i < levels; i++) {
        const w = tower ? 10 - i : 9;
        const block = new T.Mesh(new T.BoxGeometry(w, 12, w), stone);
        block.position.y = 6 + i * 12;
        group.add(block);
        const ledge = new T.Mesh(new T.BoxGeometry(w + 1, 1, w + 1), trim);
        ledge.position.y = 12 + i * 12;
        group.add(ledge);
        if (i >= 2)
          for (let k = 0; k < 4; k++) {
            const angle = (k * Math.PI) / 2;
            const bell = new T.Mesh(
              new T.CapsuleGeometry(1.25, 3, 4, 8),
              slate,
            );
            bell.position.set(
              Math.sin(angle) * (w / 2 - 0.6),
              i * 12 + 6,
              Math.cos(angle) * (w / 2 - 0.6),
            );
            group.add(bell);
          }
      }
      const spire = new T.Mesh(
        new T.ConeGeometry(tower ? 4 : 6.5, 9, tower ? 8 : 4),
        slate,
      );
      spire.rotation.y = Math.PI / 4;
      spire.position.y = levels * 12 + 4.5;
      group.add(spire);
      scene.add(group);
    }
  }
}
