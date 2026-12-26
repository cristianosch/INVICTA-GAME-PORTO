import type R from "@dimforge/rapier3d-compat";
import { post } from "../physics/Scenery";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Ground } from "./Terrain";
import type { MapData } from "./World";

// The street axis is mapped. The kerb and lantern spacing are illustrative.
export function promenade(
  scene: T.Scene,
  m: MapData,
  height: Ground,
  physics: R.World,
) {
  const road = m.roads.find(({ p }) =>
    p.some(([x, z]) => x === m.spawn[1][0] && z === m.spawn[1][1]),
  );
  if (!road) return;
  const path = new T.CurvePath<T.Vector3>();
  road.p.slice(1).forEach(([x, z], i) => {
    const [a, b] = road.p[i];
    path.add(new T.LineCurve3(new T.Vector3(a, 0, b), new T.Vector3(x, 0, z)));
  });
  const length = path.getLength();
  function edge(d: number, offset: number) {
    const t = d / length,
      p = path.getPoint(t),
      dir = path.getTangent(t);
    p.x += dir.z * offset;
    p.z -= dir.x * offset;
    p.y = height(p.x, p.z);
    return p;
  }
  const pools: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>[] = [];
  let glass: T.MeshStandardMaterial | undefined;
  const iron: T.BufferGeometry[] = [],
    lights: T.BufferGeometry[] = [],
    stone: T.BufferGeometry[] = [];
  for (let d = 9; d < length - 2; d += 21) {
    const p = edge(d, road.w / 2 + 1.1);
    post(physics, p.x, p.y, p.z, 0.18);
    const pool = new T.Mesh(
      new T.PlaneGeometry(8, 8),
      new T.ShaderMaterial({
        uniforms: { strength: { value: 0 } },
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader:
          "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader:
          "varying vec2 v; uniform float strength;void main(){float a=1.-smoothstep(0.,.5,distance(v,vec2(.5))); gl_FragColor=vec4(1.,.62,.24,a*strength);}",
      }),
    );
    pool.rotation.x = -Math.PI / 2;
    const pos = pool.geometry.getAttribute("position");
    for (let i = 0; i < pos.count; i++)
      pos.setZ(i, height(p.x + pos.getX(i), p.z - pos.getY(i)) - p.y + 0.15);
    pool.position.copy(p);
    pools.push(pool);
    scene.add(pool);
    function column(
      bottom: number,
      top: number,
      y: number,
      h: number,
      glass = false,
    ) {
      const geo = new T.CylinderGeometry(top, bottom, h, 8).translate(
        p.x,
        p.y + y,
        p.z,
      );
      if (glass) lights.push(geo);
      else iron.push(geo);
    }
    column(0.19, 0.13, 0.32, 0.75);
    column(0.084, 0.05, 2, 3.2);
    column(0.07, 0.24, 3.58, 0.22);
    column(0.2, 0.26, 3.94, 0.52, true);
    column(0.32, 0.05, 4.32, 0.24);
    column(0.045, 0.015, 4.53, 0.2);
  }
  for (let d = 0; d < length - 0.1; d += 1.2) {
    const a = edge(d, road.w / 2 + 0.18),
      b = edge(Math.min(length, d + 1.18), road.w / 2 + 0.18);
    const slab = new T.BoxGeometry(0.36, 0.14, a.distanceTo(b));
    const rotation = new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0, 0, 1),
      b.clone().sub(a).normalize(),
    );
    slab
      .applyQuaternion(rotation)
      .translate((a.x + b.x) / 2, (a.y + b.y) / 2 + 0.012, (a.z + b.z) / 2);
    stone.push(slab);
  }
  for (const [parts, color] of [
    [iron, "#203437"],
    [lights, "#fff1c1"],
    [stone, "#93897e"],
  ] as const) {
    if (!parts.length) continue;
    const mesh = new T.Mesh(
      mergeGeometries(parts),
      new T.MeshStandardMaterial({
        color,
        emissive: parts === lights ? "#ffd692" : "#000000",
      }),
    );
    if (parts === lights) glass = mesh.material;
    mesh.castShadow = true;
    scene.add(mesh);
  }
  return (night: number) => {
    if (glass) glass.emissiveIntensity = night * 2;
    for (const pool of pools) {
      pool.visible = night > 0.01;
      pool.material.uniforms.strength.value = night * 0.42;
    }
  };
}
