import "./style.css";
import * as T from "three";
import R from "@dimforge/rapier3d-compat";
import { wrap } from "comlink";
import type { read } from "./workers/world.worker";
import { sector, streets, type MapData } from "./world/World";
import { vehicle, drive, car } from "./physics/Vehicle";
import { minimap } from "./ui/Minimap";
const $ = <E extends HTMLElement = HTMLElement>(s: string) =>
  document.querySelector<E>(s)!;
const menu = $("main"),
  hud = $("aside"),
  play = $("#play"),
  bar = $<HTMLProgressElement>("progress"),
  dialog = $<HTMLDialogElement>("dialog"),
  article = $("article"),
  map = $<HTMLCanvasElement>("aside canvas"),
  debug = $("pre");
async function start() {
  const base = import.meta.env.VITE_MAP || "/maps/porto";
  const m: MapData & { date: string } = await (
    await fetch(base + "/manifest.json")
  ).json();
  bar.value = 15;
  await R.init();
  const physics = new R.World({ x: 0, y: -9.81, z: 0 });
  physics.createCollider(
    R.ColliderDesc.cuboid(2000, 0.5, 2000)
      .setTranslation(0, -0.5, 0)
      .setFriction(0),
  );
  const body = vehicle(physics);
  physics.createCollider(
    R.ColliderDesc.cuboid(0.95, 0.62, 2.14).setFriction(0),
    body,
  );
  const renderer = new T.WebGLRenderer({ antialias: true });
  document.body.append(renderer.domElement);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(59, 1, 0.08, 1200);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  scene.background = new T.Color("#a7d6ee");
  scene.fog = new T.FogExp2("#ffebd4", 0.0029);
  const sun = new T.DirectionalLight("#ffdfae", 2.45);
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -50,
    right: 50,
    top: 50,
    bottom: -50,
  });
  sun.shadow.bias = -0.0003;
  scene.add(sun, sun.target, new T.HemisphereLight("#fffaff", "#e9b99a", 1.65));
  const floor = new T.Mesh(
    new T.PlaneGeometry(4000, 4000),
    new T.MeshStandardMaterial({ color: "#cabba4" }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const water = streets(m, scene),
    model = car(),
    draw = minimap(m, map);
  scene.add(model);
  const shade = new T.Mesh(
    new T.PlaneGeometry(2.4, 4.9),
    new T.MeshBasicMaterial({
      color: 0x100c19,
      transparent: true,
      opacity: 0.48,
    }),
  );
  shade.rotation.x = -Math.PI / 2;
  model.add(shade);
  shade.position.y = -0.566;
  const sky = new T.Mesh(
    new T.SphereGeometry(900, 32, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        "varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 dir;
void main(){
vec3 n=normalize(dir);
float t=pow(clamp(n.y*1.65,0.,1.),.6);
vec3 c=mix(vec3(1.,.79,.57),vec3(.07,.38,.72),t);
float sun=max(dot(n,normalize(vec3(.39,.21,-.9))),0.);
gl_FragColor=vec4(c+vec3(1.,.65,.34)*(pow(sun,60.)*.55+smoothstep(.9991,.9993,sun)*2.),1.);
#include <colorspace_fragment>
}`,
    }),
  );
  scene.add(sky);
  const riverPath = new Path2D();
  for (const poly of m.water)
    for (const ring of poly) {
      riverPath.moveTo(...ring[0]);
      for (const pt of ring) riverPath.lineTo(...pt);
    }
  const probe = document.createElement("canvas").getContext("2d")!;
  const bridge = new T.Line3(
    new T.Vector3(m.bridge[0][0], 0, m.bridge[0][1]),
    new T.Vector3(m.bridge[1][0], 0, m.bridge[1][1]),
  );
  const point = new T.Vector3(),
    nearest = new T.Vector3();
  const reader = wrap<typeof read>(
    new Worker(new URL("./workers/world.worker.ts", import.meta.url), {
      type: "module",
    }),
  );
  const loaded = new Map<string, ReturnType<typeof sector>>();
  let cell = "",
    quality = 1;
  async function stream(x: number, z: number) {
    const a = Math.floor(x / m.size),
      b = Math.floor(z / m.size),
      id = a + "_" + b + ":" + quality;
    if (cell === id) return;
    cell = id;
    const keys = m.keys.filter((k) => {
      const [i, j] = k.split("_").map(Number);
      return (
        Math.max(Math.abs(a - i), Math.abs(b - j)) <= (quality === 3 ? 2 : 1)
      );
    });
    for (const [k, v] of loaded)
      if (!keys.includes(k)) {
        v.dispose();
        loaded.delete(k);
      }
    for (const k of keys)
      if (!loaded.has(k)) {
        const data = await reader(base + "/chunks/" + k + ".json?v=" + m.date);
        if (cell !== id) return;
        const part = sector(data, physics);
        scene.add(part.group);
        loaded.set(k, part);
        bar.value = 40 + (55 * loaded.size) / keys.length;
        await new Promise(requestAnimationFrame);
      }
  }
  function resize() {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, [0.75, 1, 1.5, 2][quality]),
    );
    renderer.setSize(innerWidth, innerHeight);
    renderer.shadowMap.enabled = quality >= 2;
    scene.fog = new T.FogExp2(
      "#ffe8ce",
      [0.005, 0.003, 0.0027, 0.002][quality],
    );
  }
  resize();
  window.onresize = resize;
  let yaw = 0,
    orbit = 0,
    dist = 7,
    mode = 0,
    started = false;
  const keys = new Set<string>();
  function reset() {
    const [[a, b], [x, z]] = m.spawn;
    yaw = Math.atan2(a - x, b - z);
    orbit = 0;
    body.setTranslation({ x, y: 0.65, z }, true);
    body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    camera.position.set(x - 6, 3, z + 2);
  }
  reset();
  bar.value = 40;
  await stream(body.translation().x, body.translation().z);
  physics.step();
  function pause(on: boolean) {
    menu.hidden = !on;
    hud.hidden = on;
    keys.clear();
    play.innerHTML = "Continuar <b>→</b>";
    $("h1").textContent = "PAUSA";
  }
  play.onclick = () => {
    started = true;
    pause(false);
  };
  $("#help").onclick = () => {
    article.innerHTML =
      "<h2>Controlos</h2>W S / ↑ ↓ · Acelerar e travar / recuar<br>A D / ← → · Virar<br>Espaço · Travão de mão<br>C · Mudar câmara<br>Arrastar / roda · Rodar / aproximar<br>R · Repor na partida<br>M · Mapa<br>F3 · Diagnóstico<br>Esc · Pausa";
    dialog.showModal();
  };
  $("#options").onclick = () => {
    article.innerHTML =
      "<h2>Definições</h2>Qualidade gráfica &nbsp; <select><option>Baixa</option><option>Média</option><option>Alta</option><option>Ultra</option></select>";
    const s = $<HTMLSelectElement>("select");
    s.selectedIndex = quality;
    s.onchange = () => {
      quality = s.selectedIndex;
      resize();
    };
    dialog.showModal();
  };
  $("#close").onclick = () => dialog.close();
  window.onkeydown = (e) => {
    if (dialog.open || !started) return;
    if (e.code === "Escape" && !e.repeat) pause(menu.hidden);
    if (!menu.hidden) return;
    keys.add(e.code);
    if (e.code === "F3") e.preventDefault();
    if (e.repeat) return;
    if (e.code === "F3") debug.hidden = !debug.hidden;
    if (e.code === "KeyR") reset();
    if (e.code === "KeyM") map.classList.toggle("large");
    if (e.code === "KeyC") {
      mode = (mode + 1) % 3;
      orbit = 0;
    }
  };
  window.onkeyup = (e) => keys.delete(e.code);
  window.onblur = () => keys.clear();
  window.onmousemove = (e) => {
    if (e.buttons && menu.hidden) orbit -= e.movementX * 0.006;
  };
  window.onwheel = (e) => {
    dist = T.MathUtils.clamp(dist + e.deltaY * 0.01, 4, 15);
  };
  const pressed = (a: string, b: string) => Number(keys.has(a) || keys.has(b));
  let last = performance.now(),
    acc = 0,
    frames = 0,
    time = last;
  function frame(now: number) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (menu.hidden) {
      acc += dt;
      while (acc >= 1 / 60) {
        yaw = drive(
          body,
          yaw,
          pressed("KeyW", "ArrowUp") - pressed("KeyS", "ArrowDown"),
          pressed("KeyA", "ArrowLeft") - pressed("KeyD", "ArrowRight"),
          keys.has("Space"),
        );
        physics.step();
        acc -= 1 / 60;
      }
    }
    const { x, y, z } = body.translation(),
      v = body.linvel(),
      speed = Math.hypot(v.x, v.z);
    point.set(x, 0, z);
    if (
      probe.isPointInPath(riverPath, x, z, "evenodd") &&
      bridge.closestPointToPoint(point, true, nearest).distanceTo(point) > 5
    )
      reset();
    if (x < -1160 || x > 905 || z < -695 || z > 1270) reset();
    void stream(x, z);
    for (const sector of loaded.values()) sector.detail(x, z);
    model.position.set(x, y + 0.015, z);
    model.rotation.y = yaw;
    shade.position.y = 0.05 - y;
    model.rotation.x = T.MathUtils.lerp(
      model.rotation.x,
      keys.has("Space")
        ? -0.035
        : Math.sin(now * 0.012) * Math.min(0.008, speed * 0.0005),
      0.18,
    );
    sun.position.set(x - 45, 80, z - 35);
    sun.target.position.copy(model.position);
    water.material.color.setHSL(
      0.52,
      0.56,
      0.34 + 0.024 * Math.sin(now * 0.001),
    );
    const target = new T.Vector3(x, 1.55, z);
    if (!started) {
      camera.position.set(x - 4.9, 1.95, z + 4.4);
      camera.lookAt(x + 1.6, 2.1, z - 6.7);
    } else {
      const d = mode === 1 ? 4 : mode === 2 ? 14 : dist + speed * 0.08;
      const desired = new T.Vector3(
        Math.sin(yaw + orbit) * d,
        mode === 2 ? 10 : mode === 1 ? 1 : 2.55,
        Math.cos(yaw + orbit) * d,
      ).add(target);
      camera.position.lerp(desired, 1 - Math.exp(-dt * 9));
      const delta = camera.position.clone().sub(target),
        len = delta.length();
      const hit = physics.castRay(
        new R.Ray(target, delta.normalize()),
        len,
        true,
        undefined,
        undefined,
        undefined,
        body,
      );
      if (hit)
        camera.position
          .copy(target)
          .addScaledVector(delta, Math.max(0.15, hit.timeOfImpact - 0.35));
      camera.lookAt(target);
      draw(x, z, yaw);
      $("output").textContent = String(Math.round(speed * 3.6));
    }
    sky.position.copy(camera.position);
    renderer.render(scene, camera);
    frames++;
    if (now - time > 1000) {
      debug.textContent =
        Math.round((1000 * frames) / (now - time)) +
        " FPS · " +
        loaded.size +
        " setores · " +
        renderer.info.render.calls +
        " chamadas · " +
        x.toFixed(1) +
        " / " +
        z.toFixed(1);
      frames = 0;
      time = now;
    }
    requestAnimationFrame(frame);
  }
  frame(performance.now());
  bar.hidden = true;
  play.hidden = false;
}
start().catch((e) => {
  console.error(e);
  $("#location").textContent =
    "Falha ao carregar o mapa ou WebGL 2. " + e.message;
});
