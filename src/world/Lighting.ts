import type R from "@dimforge/rapier3d-compat";
import { post } from "../physics/Scenery";
import * as T from "three";
import { nearbyInstances } from "./Visibility";
import type { Point } from "./World";
import type { Ground } from "./Terrain";

export function cityLights(
  scene: T.Scene,
  points: Point[],
  height: Ground,
  physics: R.World,
) {
  points = points.filter(
    ([x, z]) => !(x > -70 && x < -50 && Math.abs(z - 311) < 4),
  );
  for (const [x, z] of points) post(physics, x, height(x, z), z, 0.105);
  const metal = new T.MeshStandardMaterial({ color: "#26343b" });
  const glass = new T.MeshStandardMaterial({
    color: "#ffebba",
    emissive: "#ffca72",
  });
  const pool = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { power: { value: 0 } },
    vertexShader: `
 varying vec2 v;
 void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}
 `,
    fragmentShader: `varying vec2 v; uniform float power;
 void main(){float a=1.-smoothstep(.0,.5,distance(v,vec2(.5))); gl_FragColor=vec4(1.,.61,.21,a*power);}
 `,
  });
  function layer(
    geometry: T.BufferGeometry,
    material: T.Material,
    ground = false,
  ) {
    const mesh = new T.InstancedMesh(geometry, material, points.length);
    points.forEach(([x, z], i) => {
      const matrix = new T.Matrix4();
      if (ground) {
        matrix.elements[1] = (height(x + 1, z) - height(x - 1, z)) / 2;
        matrix.elements[9] = (height(x, z + 1) - height(x, z - 1)) / 2;
      }
      mesh.setMatrixAt(
        i,
        matrix.setPosition(x, height(x, z) + (ground ? 0.105 : 0), z),
      );
    });
    scene.add(mesh);
    return nearbyInstances(mesh);
  }
  const parts = [
    layer(
      new T.CylinderGeometry(0.055, 0.105, 4, 7).translate(0, 1.95, 0),
      metal,
    ),
    layer(
      new T.CylinderGeometry(0.31, 0.035, 0.28, 6)
        .rotateX(Math.PI)
        .translate(0, 4.52, 0),
      metal,
    ),
    layer(
      new T.CylinderGeometry(0.24, 0.15, 0.46, 6).translate(0, 4.17, 0),
      glass,
    ),
  ];
  const glow = layer(
    new T.PlaneGeometry(8, 8).rotateX(-Math.PI / 2),
    pool,
    true,
  );
  return (x: number, z: number, night: number) => {
    parts.forEach((update) => update(x, z, 190));
    glow(x, z, night > 0.01 ? 115 : 0);
    glass.emissiveIntensity = night * 2.5;
    pool.uniforms.power.value = night * 0.52;
  };
}
