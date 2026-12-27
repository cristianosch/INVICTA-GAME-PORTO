import * as T from "three";

export function serviceFor(route: number, slot: number, kind: number) {
  if (kind === 3 || kind === 6) return;
  if (route === 0) return slot === 0 ? "gnr" : "ambulance";
  const seed = (route * 7 + slot * 13) % 31;
  if (seed === 0) return "ambulance";
  if (seed === 1 || seed === 2) return "gnr";
}
export function responding(elapsed: number, route: number) {
  return (elapsed + route * 17) % 65 < 16;
}

type Part = (
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  l: number,
  paint: string,
  angle?: number,
  mesh?: T.InstancedMesh,
) => void;
export function streetDetails(
  part: Part,
  forms: T.InstancedMesh,
  bulbs: T.InstancedMesh,
) {
  const letters: string[] = [];
  letters.push(
    "111010101110",
    "100011101010",
    "101010101110",
    "101010101100",
    "111010101010",
  );
  function emergency(medic: boolean, active: boolean, t: number) {
    const stripe = medic ? "#e74927" : "#105c49";
    const roof = medic ? 2.36 : 1.75;
    if (medic) {
      part(0, 1.63, 0.65, 1.83, 1.44, 2.77, "#f8eb86", 0, forms);
      part(0, 1.61, 2.045, 0.025, 1.39, 0.025, "#636663");
      for (const s of [-1, 1])
        part(0.44 * s, 1.71, 2.055, 0.66, 0.48, 0.034, "#263e4d", 0, forms);
    }
    part(0, roof, -0.36, 1.23, 0.09, 0.24, "#242b32");
    for (const s of [-1, 1]) {
      const flash = active && Math.sin(t * 15) * s > 0;
      part(
        s * 0.44,
        roof + 0.085,
        -0.36,
        0.41,
        0.13,
        0.24,
        flash ? "#71efff" : "#1844ab",
        0,
        flash ? bulbs : forms,
      );
      part(s * 0.904, 0.76, 0, 0.03, 0.24, 3.8, stripe);
      part(s * 0.904, 0.94, 0, 0.03, 0.047, 3.8, medic ? "#faff4b" : "#acc6bf");
      if (medic) {
        part(0.93 * s, 1.66, 0.68, 0.04, 0.74, 0.23, "#1555a5");
        part(0.93 * s, 1.66, 0.68, 0.04, 0.23, 0.74, "#1555a5");
        part(0.93 * s, 1.14, 0.65, 0.04, 0.11, 2.72, stripe);
      } else
        letters.forEach((line, row) => {
          for (let col = 0; col < line.length; col++)
            if (line[col] === "1")
              part(
                0.928 * s,
                0.84 - row * 0.041,
                (5.5 - col) * 0.064 * s,
                0.019,
                0.042,
                0.065,
                "#ffffff",
              );
        });
    }
    part(0, 0.84, medic ? 2.06 : 2.02, 1.74, 0.12, 0.034, stripe);
  }
  function dog(gait: number, base: T.Matrix4) {
    const fur = "#ad6836",
      dark = "#352a25";
    const original = base.clone();
    // A trela liga a mão ao colar.
    const end = new T.Vector3(0.84, 0.53, -0.51),
      start = new T.Vector3(0.25, 0.82, Math.sin(gait) * 0.3),
      v = end.clone().sub(start);
    base
      .multiply(
        new T.Matrix4().makeTranslation(...start.lerp(end, 0.5).toArray()),
      )
      .multiply(
        new T.Matrix4().makeRotationFromQuaternion(
          new T.Quaternion().setFromUnitVectors(
            new T.Vector3(0, 1, 0),
            v.clone().normalize(),
          ),
        ),
      );
    part(0, 0, 0, 0.018, v.length(), 0.018, dark);
    base
      .copy(original)
      .multiply(new T.Matrix4().makeTranslation(0.84, 0, -0.26));
    part(0, 0.38, 0, 0.27, 0.3, 0.68, fur, 0, forms);
    part(0, 0.51, -0.25, 0.25, 0.085, 0.24, "#b51b28", 0, forms);
    part(0, 0.64, -0.32, 0.29, 0.26, 0.29, fur, 0, forms);
    part(0, 0.6, -0.49, 0.18, 0.12, 0.19, "#efcc97", 0, forms);
    part(0, 0.63, -0.58, 0.084, 0.066, 0.06, dark, 0, forms);
    part(0, 0.51, 0.39, 0.066, 0.39, 0.075, fur, 0.8 + gait, forms);
    for (const s of [-1, 1]) {
      part(s * 0.14, 0.605, -0.31, 0.077, 0.23, 0.17, dark, 0.24, forms);
      part(s * 0.066, 0.665, -0.462, 0.032, 0.032, 0.025, dark);
      for (const f of [-1, 1])
        part(
          s * 0.093,
          0.17,
          0.23 * f + 0.12 * gait * s * f,
          0.086,
          0.36,
          0.105,
          fur,
          -gait * s * f,
          forms,
        );
    }
    base.copy(original);
  }
  return { dog, emergency };
}
