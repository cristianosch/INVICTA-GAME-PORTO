import R from "@dimforge/rapier3d-compat";

export function post(
  world: R.World,
  x: number,
  y: number,
  z: number,
  radius: number,
  height = 4,
) {
  world.createCollider(
    R.ColliderDesc.cylinder(height / 2, radius)
      .setTranslation(x, y + height / 2, z)
      .setFriction(0),
  );
}

export function furniture(
  world: R.World,
  origin: { x: number; z: number },
  ground: number,
  yaw: number,
  across: number,
  along: number,
  width: number,
  height: number,
  depth: number,
) {
  const x = origin.x + Math.cos(yaw) * across + Math.sin(yaw) * along;
  const z = origin.z - Math.sin(yaw) * across + Math.cos(yaw) * along;
  return world.createCollider(
    R.ColliderDesc.cuboid(width / 2, height / 2, depth / 2)
      .setTranslation(x, ground + height / 2, z)
      .setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) })
      .setFriction(0),
  );
}
