import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export function car(paint = "#cc4317") {
  const g = new T.Group();
  function part(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    r = 0.05,
  ) {
    const mesh = new T.Mesh(
      new RoundedBoxGeometry(w, h, d, Math.max(w, h, d) > 1 ? 3 : 1, r),
      new T.MeshStandardMaterial({ color, roughness: 0.38 }),
    );
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    g.add(mesh);
    return mesh;
  }
  const black = "#171922";
  // Taper the glasshouse and the bonnet independently of the door pivots.
  function sculpt(mesh: T.Mesh, glass: boolean) {
    const p = mesh.geometry.getAttribute("position");
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i),
        z = p.getZ(i),
        x = p.getX(i),
        t = T.MathUtils.clamp((y + 0.31) / 0.62, 0, 1);
      if (glass)
        p.setXYZ(
          i,
          x * (1 - 0.18 * t),
          y - 0.045 * x * x,
          z * (1 - 0.36 * t) + 0.125 * t,
        );
      else
        p.setXYZ(
          i,
          x * (1 - 0.065 * Math.pow(z / 2.2, 4)),
          y - 0.13 * t * Math.pow(Math.max(0, -z / 2.2), 2),
          z,
        );
    }
    // Average face normals at the duplicated seams of RoundedBoxGeometry.
    mesh.geometry.computeVertexNormals();
    const normals = mesh.geometry.getAttribute("normal"),
      sums = new Map<string, T.Vector3>();
    const keys: string[] = [];
    for (let i = 0; i < p.count; i++) {
      const key = [p.getX(i), p.getY(i), p.getZ(i)]
        .map((n) => Math.round(n * 10000))
        .join(",");
      const n = sums.get(key) ?? new T.Vector3();
      n.add(new T.Vector3().fromBufferAttribute(normals, i));
      sums.set(key, n);
      keys.push(key);
    }
    keys.forEach((key, i) => {
      const n = sums.get(key)!.normalize();
      normals.setXYZ(i, n.x, n.y, n.z);
    });
  }
  sculpt(part(0, -0.041, 0, 1.94, 0.76, 4.36, paint, 0.225), false);
  sculpt(part(0, 0.485, 0.08, 1.83, 0.68, 2.99, "#17242b", 0.212), true);
  part(0, 0.811, 0.22, 1.39, 0.083, 1.72, paint, 0.041);
  part(0, -0.315, 0, 1.96, 0.14, 4.32, black);
  part(0, 0.108, 2.151, 1.73, 0.177, 0.092, "#220f18");
  part(0, -0.136, 2.186, 0.565, 0.153, 0.018, "#f8f3df");
  part(-0.25, -0.136, 2.2, 0.048, 0.15, 0.013, "#234eab");
  // Raised plate characters in a seven-segment face.
  ["abcdef", "abefg", "bc", "abcdef", "abcefg", "abcefg"].forEach(
    (glyph, j) => {
      const x = (j - 2.5) * 0.069 + 0.021;
      for (const [k, segment] of [..."abcdefg"].entries()) {
        if (!glyph.includes(segment)) continue;
        const flat = k === 0 || k === 3 || k === 6;
        const dx = [0, 1, 1, 0, -1, -1, 0][k] * 0.019,
          dy = [2, 1, -1, -2, -1, 1, 0][k] * 0.019;
        part(
          x + dx,
          -0.136 + dy,
          2.2,
          flat ? 0.041 : 0.009,
          flat ? 0.009 : 0.039,
          0.006,
          black,
          0.001,
        );
      }
    },
  );
  part(0, 0.165, 2.206, 1.66, 0.025, 0.02, "#fc2539");
  part(0, 0.31, 1.96, 1.72, 0.048, 0.25, paint);
  part(0, 0.748, 1.125, 0.48, 0.025, 0.042, "#ed1431");
  part(0, -0.119, -2.163, 1.01, 0.209, 0.061, black);
  for (const s of [-1, 1]) {
    part(s * 0.58, -0.34, 2.17, 0.235, 0.095, 0.102, "#a4abb2");
    part(s * 0.58, -0.34, 2.227, 0.19, 0.065, 0.028, black);
    part(s * 0.947, -0.275, 0, 0.081, 0.093, 2.28, black);
    part(s * 0.78, 0.54, 0.27, 0.078, 0.547, 0.095, black).rotation.z =
      s * 0.27;
    part(s * 0.75, 0.548, 1.245, 0.114, 0.765, 0.122, paint).rotation.x = -0.69;
  }
  for (const side of [-1, 1]) {
    const door = new T.Group();
    door.name = "door" + side;
    door.position.set(side * 0.97, 0, -0.74);
    g.add(door);
    door.attach(part(side * 0.99, -0.015, 0, 0.07, 0.45, 1.48, paint));
    door.attach(part(side * 0.947, 0.29, 0, 0.037, 0.035, 1.48, "#bbbfc3"));
    door.attach(part(side * 1.04, 0.105, 0.51, 0.03, 0.045, 0.22, black));
    part(side * 0.62, 0.09, 2.208, 0.46, 0.052, 0.04, "#ff1925");
    part(side * 0.64, 0.075, -2.16, 0.5, 0.13, 0.04, "#fffada");

    part(side * 1, 0.29, -0.77, 0.25, 0.13, 0.22, paint);

    for (const z of [-1.33, 1.38]) {
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5;
        part(
          side * 1.04,
          -0.22 + 0.12 * Math.cos(a),
          z + 0.12 * Math.sin(a),
          0.024,
          0.207,
          0.036,
          "#ced1cc",
        ).rotation.x = a;
      }
      for (const radius of [0.37, 0.245, 0.211, 0.06]) {
        const wheel = new T.Mesh(
          new T.CylinderGeometry(radius, radius, 0.27 - radius * 0.1, 24),
          new T.MeshStandardMaterial({
            color: radius === 0.245 || radius === 0.06 ? "#b8b2a1" : black,
          }),
        );
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(side * 0.91, -0.22, z);
        g.add(wheel);
      }
    }
  }
  // Keep the door pivots independent and batch the rigid body by vertex colour.
  for (const group of [
    g,
    ...g.children.filter((child) => child instanceof T.Group),
  ]) {
    const pieces: T.BufferGeometry[] = [];
    for (const child of [...group.children]) {
      if (!(child instanceof T.Mesh)) continue;
      child.updateMatrix();
      const geo: T.BufferGeometry = child.geometry.index
        ? child.geometry.toNonIndexed()
        : child.geometry;
      geo.applyMatrix4(child.matrix);
      const rgb = new Float32Array(geo.getAttribute("position").count * 3);
      for (let i = 0; i < rgb.length; i += 3)
        child.material.color.toArray(rgb, i);
      geo.setAttribute("color", new T.BufferAttribute(rgb, 3));
      geo.setAttribute(
        "paint",
        new T.BufferAttribute(
          new Uint8Array(rgb.length / 3).fill(
            Number(
              child.material.color.getHex() === new T.Color(paint).getHex(),
            ),
          ),
          1,
        ),
      );
      pieces.push(geo);
      child.removeFromParent();
      child.material.dispose();
    }
    const shell = new T.Mesh(
      mergeGeometries(pieces),
      new T.MeshStandardMaterial({
        vertexColors: true,
        metalness: 0.43,
        roughness: 0.225,
      }),
    );
    // Reflexo estilizado do horizonte nos vidros e na pintura.
    shell.material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
     vec3 reflected=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
     float fresnel=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
     float band=smoothstep(-.05,.08,reflected.y)*(1.-smoothstep(.08,.75,reflected.y));
     float lightLevel=clamp(length(outgoingLight)*1.6,.035,1.);
     outgoingLight+=vec3(.69,.82,1.)*lightLevel*(.045+.32*fresnel+.13*band)*smoothstep(-.3,.1,reflected.y);
     float tail=step(.73,vColor.r)*(1.-step(.045,vColor.g))*(1.-step(.07,vColor.b));
     outgoingLight+=vec3(1.,.017,.006)*tail*1.35;
     #include <opaque_fragment>`,
      );
    };
    shell.receiveShadow = shell.castShadow = true;
    group.add(shell);
  }
  return g;
}
export function vehicle(world: R.World) {
  return world.createRigidBody(
    R.RigidBodyDesc.dynamic().lockRotations().setCcdEnabled(true),
  );
}
export function drive(
  body: R.RigidBody,
  yaw: number,
  gas: number,
  turn: number,
  brake: boolean,
  kind = 0,
  canTurn?: (angle: number) => boolean,
) {
  const v = body.linvel();
  const drift =
    (v.x * Math.cos(yaw) - v.z * Math.sin(yaw)) * (brake ? 0.91 : 0.79);
  let speed = -v.x * Math.sin(yaw) - v.z * Math.cos(yaw);
  speed = T.MathUtils.clamp(
    speed * (brake ? 0.91 : gas ? 0.997 : 0.981) +
      gas *
        (gas * speed < 0
          ? 0.29
          : kind === 2
            ? 0.18
            : kind === 3
              ? 0.102
              : 0.145),
    -10,
    kind === 3 ? 17 : kind === 2 ? 35 : 32,
  );
  const change =
    turn *
    Math.sign(speed) *
    Math.min(kind === 2 ? 0.044 : 0.032, Math.abs(speed) * 0.005);
  if (change && (!canTurn || canTurn(yaw + change))) yaw += change;
  body.setRotation(
    { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) },
    true,
  );
  body.setLinvel(
    {
      x: -speed * Math.sin(yaw) + drift * Math.cos(yaw),
      y: v.y,
      z: -speed * Math.cos(yaw) - drift * Math.sin(yaw),
    },
    true,
  );
  return yaw;
}
