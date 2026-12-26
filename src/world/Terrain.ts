import { post } from "../physics/Scenery";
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
    for (const { w, p, name } of m.roads) {
      if (
        layer === 2 &&
        (name === "Rua do Cais da Ribeira" ||
          name === "Avenida de Gustavo Eiffel")
      )
        continue;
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
  const [buffer, treeData, gardens] = await Promise.all([
    fetch(base + "/terrain/porto.bin").then((r) => r.arrayBuffer()),
    fetch(base + "/terrain/trees.json").then(
      (r) => r.json() as Promise<[number, number, number?][]>,
    ),
    fetch(base + "/terrain/gardens.json").then((r) => r.json()),
  ]);
  const values = new Int16Array(buffer);
  // Level the quay and the avenue across their widths, taper into the hillside.
  for (const road of m.roads) {
    if (
      ![
        "Avenida de Gustavo Eiffel",
        "Rua da Ribeira Negra",
        "Rua do Cais da Ribeira",
      ].includes(road.name ?? "")
    )
      continue;
    for (let j = 1; j < road.p.length; j++) {
      const [x, z] = road.p[j - 1],
        [a, b] = road.p[j],
        length = Math.hypot(a - x, b - z);
      for (let i = 0; i < values.length; i++) {
        const u = (i % 231) * 10 - 1250 - x,
          v = Math.floor(i / 231) * 10 - 850 - z;
        const t = T.MathUtils.clamp(
          (u * (a - x) + v * (b - z)) / (length * length || 1),
          0,
          1,
        );
        const d = Math.hypot(u - t * (a - x), v - t * (b - z));
        if (d < 32)
          values[i] = Math.min(values[i], 306 + Math.max(0, d - 15) * 44);
      }
    }
  }
  // Retirar o piso de colisão submerso sob a rampa e o pontão.
  for (let z = 560; z <= 600; z += 10)
    for (let x = 30; x <= 70; x += 10)
      values[(z / 10 + 85) * 231 + x / 10 + 125] = -600;
  const { mesh, height } = grid(values);
  const floor = new T.Mesh(
    mesh,
    new T.MeshStandardMaterial({ map: pavement(m, gardens) }),
  );
  // Decode pavement, road and marking coverage separately to keep kerbs crisp.
  floor.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      `
    vec2 loc=vec2(vMapUv.x,1.-vMapUv.y)*2300.-vec2(1250.,850.);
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
    vec2 court=abs(loc-vec2(-72.,312.));
    if(court.x<21.&&court.y<15.){
     mask.gb=vec2(0.);
     paving=vec3(.48,.44,.38)*(.94+.09*stone-.22*joint*(1.-smoothstep(.15,.55,length(fwidth(slab)))));
    }
    float quayDist=abs(loc.y-(548.-loc.x*.18));
    if(loc.x> -157.&&loc.x<70.&&quayDist<6.8){
      paving=asphalt=vec3(.39,.4,.405)*(1.+(.16*(stone-.5)-.35*joint)*(1.-smoothstep(.15,.55,length(fwidth(slab)))));
    }
    if(loc.x>130.&&loc.x<306.88){
      float offset=loc.y-513.97+(loc.x-171.33)*(loc.x<171.33?.283:.29155);
      float stripe=1.-smoothstep(.07,.15+fwidth(offset),abs(offset));
      if(abs(offset)<1.&&mod(loc.x,6.)<2.6)asphalt=mix(asphalt,vec3(.82),stripe);
    }
    float road=smoothstep(.43,.57,mask.g);
    float aggregate=(speck-.5)*(1.-smoothstep(.7,3.,length(fwidth(vMapUv*46000.))));
    asphalt*=1.+.52*aggregate;
    diffuseColor.rgb*=mix(paving,asphalt,road)*(.91+.18*speck);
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
  // Baixar apenas o leito visível. O colisor conserva o piso da travessia.
  const river = new Path2D();
  for (const polygon of m.water)
    for (const ring of polygon) {
      river.moveTo(...ring[0]);
      for (const pt of ring) river.lineTo(...pt);
      river.closePath();
    }
  const ctx = document.createElement("canvas").getContext("2d")!;
  const vertices = mesh.getAttribute("position");
  for (let i = 0; i < vertices.count; i++) {
    if (
      vertices.getY(i) < 4 &&
      ctx.isPointInPath(river, vertices.getX(i), vertices.getZ(i), "evenodd")
    )
      vertices.setY(i, -6);
  }
  mesh.computeVertexNormals();
  // A ortofoto DGT 2025 mostra a frente do terreiro desimpedida.
  const trees = treeData.filter(
    ([x, z]) => !(x > -94 && x < -54 && z > 298 && z < 322),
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
    post(physics, x, y, z, 0.23);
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
    floor,
    updateTrees(x: number, z: number, radius: number) {
      nearbyTrees.forEach((update) => update(x, z, radius));
    },
  };
}
