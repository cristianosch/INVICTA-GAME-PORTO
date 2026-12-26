import * as T from "three";
export function label(text: string, width: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 144;
  const c = canvas.getContext("2d")!;
  c.fillStyle = "#102a36";
  c.fillRect(0, 0, 1024, 144);
  c.fillStyle = "#f8d89e";
  c.textAlign = "center";
  c.font = "bold 70px Georgia";
  c.fillText(text, 512, 95);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.Mesh(
    new T.PlaneGeometry(width, width * 0.14),
    new T.MeshBasicMaterial({ map }),
  );
}
export function block(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: string,
) {
  const item = new T.Mesh(
    new T.BoxGeometry(w, h, d),
    new T.MeshStandardMaterial({ color }),
  );
  item.position.set(x, y, z);
  parent.add(item);
  return item;
}
