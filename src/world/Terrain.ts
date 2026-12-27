import { alignQuay } from "./Quay";
import { foliage } from "./Foliage";
import { surfaces } from "./Surfaces";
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
    if (layer === 2) {
      ctx.lineCap = "butt";
      ctx.setLineDash([2.6, 4]);
    }
    for (const { w, p, name } of m.roads) {
      if (
        layer === 2 &&
        (w < 7 ||
          name === "Rua do Cais da Ribeira" ||
          name === "Avenida de Gustavo Eiffel")
      )
        continue;
      ctx.lineWidth = [w + 2, w, 0.32][layer];
      ctx.beginPath();
      ctx.moveTo(...p[0]);
      for (const pt of p) ctx.lineTo(...pt);
      ctx.stroke();
    }
  }
  ctx.globalCompositeOperation = "destination-out";
  ctx.setLineDash([]);
  for (const polygon of m.water) {
    ctx.beginPath();
    for (const ring of polygon) {
      ctx.moveTo(...ring[0]);
      for (const pt of ring) ctx.lineTo(...pt);
      ctx.closePath();
    }
    ctx.fill("evenodd");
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
  alignQuay(m);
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
        if (d <= 21) values[i] = 306;
        else if (d < 32)
          values[i] = Math.min(values[i], 306 + Math.max(0, d - 15) * 44);
      }
    }
  }
  // Nivelar também os vértices que suportam as rodas na transição para o arco.
  const [[ax, az], [bx, bz]] = m.bridge;
  const length = Math.hypot(bx - ax, bz - az);
  for (let i = 0; i < values.length; i++) {
    const x = (i % 231) * 10 - 1250 - ax,
      z = Math.floor(i / 231) * 10 - 850 - az;
    const along = ((bx - ax) * x + (bz - az) * z) / length;
    const across = ((bz - az) * x - (bx - ax) * z) / length;
    if (along >= -14 && along <= length + 5 && Math.abs(across) < 15)
      values[i] = 306;
  }
  // Retirar o piso de colisão submerso sob a rampa e o pontão.
  for (let z = 560; z <= 600; z += 10)
    for (let x = 30; x <= 70; x += 10)
      values[(z / 10 + 85) * 231 + x / 10 + 125] = -600;
  const { mesh, height } = grid(values);
  const floor = new T.Mesh(
    mesh,
    new T.MeshStandardMaterial({
      map: pavement(m, gardens),
      normalMap: surfaces.asphalt_02_nor_gl,
      roughness: 0.78,
    }),
  );
  // Decode pavement, road and marking coverage separately to keep kerbs crisp.
  floor.material.onBeforeCompile = (shader) => {
    shader.uniforms.asphaltTex = { value: surfaces.asphalt_02_diff };
    shader.uniforms.stoneTex = { value: surfaces.cobblestone_floor_05_diff };
    shader.uniforms.stoneNormal = {
      value: surfaces.cobblestone_floor_05_nor_gl,
    };
    shader.fragmentShader =
      "uniform sampler2D asphaltTex,stoneTex,stoneNormal;\n" +
      shader.fragmentShader
        .replace(
          "#include <map_fragment>",
          `
 vec2 loc=vec2(vMapUv.x,1.-vMapUv.y)*2300.-vec2(1250.,850.);
 vec4 surfaceMask=texture2D(map,vMapUv);if(surfaceMask.a<0.5)discard;vec3 mask=surfaceMask.rgb;
 float road=smoothstep(.35,.65,mask.g);
 float park=smoothstep(.4,.6,mask.b)*(1.-smoothstep(.0,.35,mask.g));
 vec2 streetUV=vMapUv*360.;
 vec2 stoneUV=vMapUv*580.;
 vec3 granite=texture2D(stoneTex,stoneUV).rgb*vec3(1.38,1.58,1.94);
 vec3 tar=texture2D(asphaltTex,streetUV).rgb*vec3(.74,.77,.84);
 float paint=smoothstep(.19,.36,mask.b);
 if(loc.x>130.&&loc.x<306.88){
 float offset=loc.y-513.97+(loc.x-171.33)*(loc.x<171.33?.283:.29155);
 if(abs(offset)<1.&&mod(loc.x,6.)<2.6)paint=1.-smoothstep(.06,.085+fwidth(offset),abs(offset));
 }
 if((loc.x> -157.&&loc.x<70.&&abs(loc.y-(548.-loc.x*.18))<6.8)||(abs(loc.x+72.)<21.&&abs(loc.y-312.)<15.))road=0.;
 tar=mix(tar,vec3(.59,.56,.47)*(.76+tar.r*2.),paint);
 granite=mix(granite,vec3(.06,.15,.035)*(.4+granite.g*3.),park);
 diffuseColor.rgb*=mix(granite,tar,road);
 `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `
 vec3 detailN=mix(texture2D(stoneNormal,stoneUV).xyz,texture2D(normalMap,streetUV).xyz,road)*2.-1.;
 detailN.xy*=mix(.68,.42,road);
 normal=normalize(tbn*detailN);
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
  // O recorte do piso e o muro usam o mesmo contorno da água.
  const positions: number[] = [],
    uv: number[] = [],
    indices: number[] = [];
  for (const polygon of m.water)
    for (const ring of polygon) {
      let distance = 0;
      for (let i = 0; i < ring.length; i++) {
        const [x, z] = ring[i],
          [a, b] = ring[(i + 1) % ring.length];
        const length = Math.hypot(a - x, b - z);
        const n = Math.ceil(length);
        if (!n) continue;
        const dx = ((b - z) * 0.42) / length,
          dz = ((x - a) * 0.42) / length;
        for (let j = 0; j <= n; j++) {
          const u = x + ((a - x) * j) / n,
            v = z + ((b - z) * j) / n,
            y = height(u, v) + 0.025;
          const k = positions.length / 3,
            t = (distance + (j * length) / n) / 4;
          positions.push(
            u,
            -8,
            v,
            u,
            y,
            v,
            u - dx,
            y,
            v - dz,
            u + dx,
            y,
            v + dz,
          );
          uv.push(t, -2, t, y / 4, t, 0, t, 0.21);
          if (j)
            indices.push(
              k - 4,
              k - 3,
              k,
              k,
              k - 3,
              k + 1,
              k - 2,
              k - 1,
              k + 2,
              k + 2,
              k - 1,
              k + 3,
            );
        }
        distance += length;
      }
    }
  const wall = new T.BufferGeometry();
  wall.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  wall.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  wall.setIndex(indices);
  wall.computeVertexNormals();
  scene.add(
    new T.Mesh(
      wall,
      new T.MeshStandardMaterial({
        map: surfaces.plastered_wall_02_diff,
        color: 0x958572,
        side: T.DoubleSide,
      }),
    ),
  );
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
    foliage(),
    new T.MeshStandardMaterial({ vertexColors: true }),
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
  trunk.castShadow = crown.castShadow = crown.receiveShadow = true;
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
