import { recovery } from "./physics/Recovery";
import { station } from "./world/Station";
import { lightVehicle } from "./physics/LightVehicle";
import { gps } from "./systems/GPS";
import { cityLights } from "./world/Lighting";
import { conversation } from "./ui/Conversation";
import { traffic } from "./systems/Traffic";
import { sound } from "./systems/Sound";
import { daylight, localTime } from "./systems/Clock";
import { promenade } from "./world/Promenade";
import { terrain, monuments } from "./world/Terrain";
import { createPlayer } from "./physics/Player";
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
  const ambient = new T.HemisphereLight("#fffaff", "#e9b99a", 1.65);
  scene.add(sun, sun.target, ambient);
  let hour = 16,
    muted = false,
    volume = 0.55,
    audio: ReturnType<typeof sound> | undefined;
  const beam = new T.SpotLight("#ffe5ac", 0, 26, 0.55, 0.72, 1.35);
  scene.add(beam, beam.target);
  const clock = $("#clock");
  const { height, updateTrees, floorCollider } = await terrain(
    base,
    m,
    scene,
    physics,
  );
  const sites = await (await fetch(base + "/terrain/landmarks.json")).json();
  monuments(scene, height, sites);
  station(scene, height);
  sites.bento = [31, 3.59];
  const lamps = promenade(scene, m, height);
  map.onclick = (event) => {
    if (!map.classList.contains("large")) return;
    const x = ((event.offsetX / map.clientWidth) * 380 - 190) / 0.14 - 120;
    const z = ((event.offsetY / map.clientHeight) * 380 - 190) / 0.14 + 300;
    chat.pin([x, z]);
  };
  const districts = await (await fetch(base + "/districts.json")).json();
  const lighting = cityLights(scene, districts.lights, height);
  const navigate = gps(scene, m.roads, height);
  const chat = conversation(dialog, article, sites);
  const centre =
    new URLSearchParams(location.search).get("inicio") === "clerigos";
  const bento = new URLSearchParams(location.search).get("inicio") === "bento";
  const startPoints = bento
    ? [
        [7.97, 26.14],
        [10.6, 4],
      ]
    : centre
      ? [
          [-363.42, 0.43],
          [-347.3, -8.11],
        ]
      : m.spawn;
  const switchStart = $<HTMLAnchorElement>("#switchStart");
  const stationLink = $<HTMLAnchorElement>("#stationLink");
  stationLink.href = bento ? "?inicio=gaia" : "?inicio=bento";
  stationLink.textContent = bento
    ? "Começar em Gaia →"
    : "Começar em São Bento →";
  switchStart.href = centre ? "?inicio=gaia" : "?inicio=clerigos";
  switchStart.textContent = centre
    ? "Começar em Gaia →"
    : "Começar nos Clérigos →";
  const city = traffic(
    scene,
    physics,
    m,
    [
      ...(await (await fetch(base + "/traffic.json")).json()),
      ...districts.extra,
    ],
    height,
    districts.walks,
    districts.parked,
  );
  const player = createPlayer(physics, height);
  const water = streets(m, scene),
    draw = minimap(m, map, sites);
  const riverTime = { value: 0 };
  water.material.onBeforeCompile = (shader) => {
    shader.uniforms.riverTime = riverTime;
    shader.vertexShader =
      "varying vec2 riverXZ;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nriverXZ=position.xz;",
      );
    shader.fragmentShader =
      "uniform float riverTime; varying vec2 riverXZ;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      vec2 p=riverXZ;
      float wave=sin(p.y*3.1+p.x*.72+riverTime*1.35+sin(p.x*.9-riverTime));
      float ripple=sin(p.y*5.7-p.x*.44-riverTime*1.8);
      float glitter=smoothstep(1.63,1.98,wave+ripple);
      float fade=1.-smoothstep(.2,1.6,length(fwidth(p)));
      diffuseColor.rgb*=1.+.08*wave*fade;
      diffuseColor.rgb+=vec3(.29,.25,.18)*glitter*fade;
    `,
      );
  };
  scene.add(player.root);
  const cars = ["Coupé laranja", "Coupé azul", "Mota", "Tuk-tuk"].map(
    (name, index) => {
      const width = [0.95, 0.95, 0.39, 0.71][index],
        length = [2.14, 2.14, 1.06, 1.35][index];
      const model =
          index < 2
            ? car(index ? "#1578c4" : undefined)
            : lightVehicle(index === 3),
        body = vehicle(physics);
      physics.createCollider(
        R.ColliderDesc.cuboid(width, 0.62, length).setFriction(0),
        body,
      );
      scene.add(model);
      const shade = new T.Mesh(
        new T.PlaneGeometry(width * 2.35, length * 2.2),
        new T.MeshBasicMaterial({
          color: 0x100c19,
          transparent: true,
          opacity: 0.48,
        }),
      );
      shade.rotation.x = -Math.PI / 2;
      model.add(shade);
      shade.position.y = -0.566;
      return { model, body, yaw: 0, name, width, length, index };
    },
  );
  let active: (typeof cars)[number] | undefined,
    jump = false;
  let blockedUntil = 0;
  let door: T.Object3D | undefined,
    doorTime = 0,
    side = 1;
  const hint = $("#hint"),
    status = $("#status");
  function nearby() {
    const p = player.body.translation();
    return cars.find((c) => {
      const local = c.model.worldToLocal(new T.Vector3(p.x, p.y, p.z));
      return (
        player.grounded() &&
        ((Math.abs(local.x) < 3 && Math.abs(local.z) < 1.9) ||
          (Math.abs(local.x) < 0.85 && Math.abs(local.z) < c.length + 1.1))
      );
    });
  }
  function interact() {
    if (doorTime > 0) return;
    const c = active ?? nearby();
    if (!c) return;
    const { body, model } = c;
    if (active) {
      if (Math.hypot(body.linvel().x, body.linvel().z) > 0.6) return;
      const exit = rescue.exit(active);
      if (!exit) {
        blockedUntil = performance.now() + 1500;
        return;
      }
      side = exit.sign;
      body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      body.setBodyType(R.RigidBodyType.Fixed, true);
      player.body.setTranslation(exit.pos, true);
      player.body.setEnabled(true);
      player.root.rotation.y = yaw;
      blockedUntil = 0;
      active = undefined;
    } else {
      const p = player.body.translation();
      side = Math.sign(model.worldToLocal(new T.Vector3(p.x, p.y, p.z)).x) || 1;
      player.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      player.body.setEnabled(false);
      active = c;
      body.setBodyType(R.RigidBodyType.Dynamic, true);
      yaw = c.yaw;
    }
    door = model.getObjectByName("door" + side);
    doorTime = door ? 0.65 : 0;
    orbit = 0;
    jump = false;
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(900, 32, 16),
    new T.ShaderMaterial({
      uniforms: { day: { value: 1 } },
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        "varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `uniform float day;varying vec3 dir;
void main(){
vec3 n=normalize(dir);
float t=pow(clamp(n.y*1.65,0.,1.),.6);
vec3 c=mix(vec3(1.,.79,.57),vec3(.07,.38,.72),t);
float sun=max(dot(n,normalize(vec3(.39,.21,-.9))),0.);
vec3 night=mix(vec3(.045,.065,.13),vec3(.002,.006,.026),t);
gl_FragColor=vec4(mix(night,c+vec3(1.,.65,.34)*(pow(sun,60.)*.55+smoothstep(.9991,.9993,sun)*2.),day),1.);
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
  const rescue = recovery(physics, floorCollider, height, (x, z) => {
    if (x < -1160 || x > 905 || z < -695 || z > 1270) return false;
    const key = Math.floor(x / m.size) + "_" + Math.floor(z / m.size);
    if (m.keys.includes(key) && !loaded.has(key)) return false;
    point.set(x, 0, z);
    return (
      !probe.isPointInPath(riverPath, x, z, "evenodd") ||
      bridge.closestPointToPoint(point, true, nearest).distanceTo(point) < 4
    );
  });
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
        const part = sector(data, physics, height);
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
  let stuck = 0;
  function reset() {
    stuck = 0;
    const [[a, b], [x, z]] = startPoints;
    yaw = Math.atan2(a - x, b - z);
    orbit = 0;
    blockedUntil = 0;
    active = undefined;
    jump = false;
    if (door) door.rotation.y = 0;
    doorTime = 0;
    cars.forEach((c, i) => {
      const pos = new T.Vector3(
        x -
          [0, 14, 5, 9][i] * Math.sin(yaw) +
          (i >= 2 ? 2.1 : 0) * Math.cos(yaw),
        0.62,
        z -
          [0, 14, 5, 9][i] * Math.cos(yaw) -
          (i >= 2 ? 2.1 : 0) * Math.sin(yaw),
      );
      c.yaw = yaw;
      pos.y += height(pos.x, pos.z);
      c.model.position.copy(pos);
      c.model.rotation.y = yaw;
      c.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      c.body.setBodyType(R.RigidBodyType.Fixed, true);
      c.body.setTranslation(pos, true);
      c.body.setRotation(c.model.quaternion, true);
    });
    player.body.setEnabled(true);
    player.body.setTranslation(
      {
        x: x - 2 * Math.cos(yaw),
        y: height(x - 2 * Math.cos(yaw), z + 2 * Math.sin(yaw)) + 0.92,
        z: z + 2 * Math.sin(yaw),
      },
      true,
    );
    player.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    player.root.rotation.y = yaw;
    camera.position.set(x - 6, height(x, z) + 3, z + 2);
  }
  reset();
  bar.value = 40;
  await stream(player.body.translation().x, player.body.translation().z);
  physics.step();
  function pause(on: boolean) {
    stationLink.hidden = switchStart.hidden = true;
    menu.hidden = !on;
    hud.hidden = on;
    keys.clear();
    jump = false;
    play.innerHTML = "Continuar <b>→</b>";
    $("h1").textContent = "PAUSA";
  }
  play.onclick = () => {
    if (!audio && window.AudioContext) audio = sound();
    void audio?.resume();
    started = true;
    pause(false);
  };
  $("#help").onclick = () => {
    article.innerHTML =
      "<h2>Controlos</h2>E · Conversar a pé ou com o carro parado<br>H · Buzinar · X · Remover destino<br>WASD / setas · Caminhar<br>Shift · Correr · Espaço · Saltar<br>F · Entrar ou sair com o carro parado<br>W S / ↑ ↓ · Acelerar e travar / recuar<br>A D / ← → · Virar<br>Espaço · Travão de mão<br>C · Mudar câmara<br>Arrastar / roda · Rodar / aproximar<br>U · Desatolar nas proximidades<br>R · Repor na partida<br>M · Mapa · Clicar para traçar rota<br>N · Alternar dia e noite<br>V · Ligar ou desligar som<br>F3 · Diagnóstico<br>Esc · Pausa";
    dialog.showModal();
  };
  $("#options").onclick = () => {
    article.innerHTML =
      "<h2>Definições</h2>Qualidade gráfica &nbsp; <select><option>Baixa</option><option>Média</option><option>Alta</option><option>Ultra</option></select><br><label>Volume <input type=range id=volume min=0 max=100></label>";
    const slider = $<HTMLInputElement>("#volume");
    slider.value = String(Math.round(volume * 100));
    slider.oninput = () => {
      volume = Number(slider.value) / 100;
      muted = false;
    };
    const s = $<HTMLSelectElement>("select");
    s.selectedIndex = quality;
    s.onchange = () => {
      quality = s.selectedIndex;
      resize();
    };
    dialog.showModal();
  };
  $("#close").onclick = () => dialog.close();
  let person: number | undefined,
    notice = "",
    noticeUntil = 0;
  window.onkeydown = (e) => {
    if (dialog.open || !started) return;
    if (e.code === "Escape" && !e.repeat) pause(menu.hidden);
    if (!menu.hidden) return;
    keys.add(e.code);
    if (e.code === "F3") e.preventDefault();
    if (e.repeat) return;
    if (e.code === "F3") debug.hidden = !debug.hidden;
    if (e.code === "KeyN") hour = daylight(hour) > 0.5 ? 22 : 10;
    if (e.code === "KeyV") muted = !muted;
    if (e.code === "KeyX") chat.clear();
    if (e.code === "KeyE" && person !== undefined) {
      keys.clear();
      jump = false;
      city.wave(person);
      chat.open(person, !!active, hour);
    }
    if (e.code === "KeyH" && active) {
      audio?.horn();
      const count = city.honk();
      notice = count ? "Acenaram-lhe de volta!" : "Buzina";
      noticeUntil = performance.now() + 1600;
    }
    if (e.code === "KeyF") interact();
    if (e.code === "Space" && !active) jump = true;
    if (e.code === "KeyU" && active) {
      const spot = rescue.find(active, m.roads);
      if (spot) {
        keys.clear();
        yaw = active.yaw = spot.yaw;
        orbit = blockedUntil = stuck = 0;
        active.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        active.body.setTranslation(spot.pos, true);
        active.body.setRotation(
          { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) },
          true,
        );
        camera.position
          .copy(spot.pos)
          .add(new T.Vector3(Math.sin(yaw) * 6, 3, Math.cos(yaw) * 6));
        notice = "Veículo desatolado";
      } else notice = "Sem espaço próximo · R para voltar à partida";
      noticeUntil = performance.now() + 2600;
    }
    if (e.code === "KeyR") reset();
    if (e.code === "KeyM") map.classList.toggle("large");
    if (e.code === "KeyC") {
      mode = (mode + 1) % 3;
      orbit = 0;
    }
  };
  window.onkeyup = (e) => keys.delete(e.code);
  window.onblur = () => {
    keys.clear();
    jump = false;
  };
  window.onmousemove = (e) => {
    if (e.buttons && menu.hidden && !map.classList.contains("large"))
      orbit -= e.movementX * 0.006;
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
    if (menu.hidden && !dialog.open) {
      acc += dt;
      while (acc >= 1 / 60) {
        if (doorTime > 0 && door) {
          doorTime = Math.max(0, doorTime - 1 / 60);
          door.rotation.y = side * Math.sin((doorTime * Math.PI) / 0.65);
        }
        if (!active) {
          player.step(
            pressed("KeyW", "ArrowUp") - pressed("KeyS", "ArrowDown"),
            pressed("KeyA", "ArrowLeft") - pressed("KeyD", "ArrowRight"),
            yaw + orbit,
            !!pressed("ShiftLeft", "ShiftRight"),
            jump,
          );
          jump = false;
        } else
          active.yaw = yaw = drive(
            active.body,
            yaw,
            pressed("KeyW", "ArrowUp") - pressed("KeyS", "ArrowDown"),
            pressed("KeyA", "ArrowLeft") - pressed("KeyD", "ArrowRight"),
            keys.has("Space"),
            active.index,
            (angle) => rescue.canTurn(active!, angle),
          );
        hour = (hour + 1 / 1800) % 24;
        city.step(1 / 60, [
          ...cars.map((c) => c.body.translation()),
          ...(active ? [] : [player.body.translation()]),
        ]);
        physics.step();
        if (active && city.contact(active)) {
          notice = "Impacto · Trave";
          noticeUntil = now + 1800;
        }
        acc -= 1 / 60;
      }
    }
    const body = active?.body ?? player.body;
    const { x, z } = started ? body.translation() : cars[0].body.translation(),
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
    updateTrees(x, z, [170, 310, 420, 550][quality]);
    for (const sector of loaded.values())
      sector.detail(x, z, [65, 115, 165, 220][quality]);
    for (const c of cars) {
      const pos = c.body.translation();
      const { x, z } = pos,
        dx = Math.sin(c.yaw),
        dz = Math.cos(c.yaw);
      const slope = (a: number, b: number) =>
        Math.atan((height(x + a, z + b) - height(x - a, z - b)) / 2);
      c.model.rotation.order = "YXZ";
      c.model.rotation.x = -slope(dx, dz);
      c.model.rotation.z = slope(dz, -dx);
      c.model.position.set(x, height(x, z) + 0.635, z);
      c.model.rotation.y = c.yaw;
      const driver = c.model.getObjectByName("driver");
      if (driver) driver.visible = active === c;
    }
    player.root.visible = started && !active;
    $("strong").hidden = !active;
    status.textContent = active
      ? active.name
      : player.animate(menu.hidden ? dt : 0);
    if (menu.hidden && !dialog.open) {
      const effort =
        pressed("KeyW", "ArrowUp") !== pressed("KeyS", "ArrowDown");
      stuck =
        active && effort && speed < 0.6 && !keys.has("Space") ? stuck + dt : 0;
    }
    hint.textContent =
      now < blockedUntil
        ? "Saída bloqueada · U para desatolar"
        : stuck > 1.3
          ? "U · Desatolar veículo"
          : active
            ? speed > 0.6
              ? "Trava para sair"
              : "F · Sair do veículo   /   U · Desatolar"
            : nearby()
              ? "F · Entrar · " + nearby()?.name
              : "Shift · Correr   /   Espaço · Saltar";
    const day = daylight(hour);
    beam.intensity = active ? 50 * (1 - day) : 0;
    if (active) {
      beam.position.copy(
        active.model.localToWorld(new T.Vector3(0, 0.35, -2.3)),
      );
      beam.target.position.copy(
        active.model.localToWorld(new T.Vector3(0, -0.8, -10)),
      );
    }
    for (const sector of loaded.values()) sector.illuminate(1 - day);
    sky.material.uniforms.day.value = day;
    lamps?.(1 - day);
    lighting(x, z, 1 - day);
    sun.intensity = 2.45 * day;
    ambient.intensity = 0.83 + 0.82 * day;
    ambient.color.setRGB(0.56 + 0.44 * day, 0.68 + 0.28 * day, 1);
    scene.fog!.color.set("#132342").lerp(new T.Color("#ffe8ce"), day);
    sun.position.set(
      x + 60 * Math.cos(((hour - 6) * Math.PI) / 12),
      height(x, z) + 20 + 60 * day,
      z - 35,
    );
    const trafficState = city.draw(body.translation(), day < 0.5);
    const nearestPerson = trafficState.closest;
    person =
      nearestPerson &&
      nearestPerson.distance < (active ? 8 : 5) &&
      (!active || speed < 0.6)
        ? nearestPerson.id
        : undefined;
    $("#social").textContent =
      now < noticeUntil
        ? notice
        : person !== undefined
          ? "E · Conversar"
          : active
            ? "H · Buzinar"
            : "";
    const nav = navigate([x, z], chat.target());
    $("#street").textContent = nav.street;
    $("#destination").textContent = chat.label(nav.route);
    map.dataset.route = String(nav.route?.points.length || 0);
    clock.dataset.people = String(trafficState.people);
    clock.textContent =
      localTime(hour) + " · " + (muted || volume === 0 ? "Sem som" : "Som");
    audio?.update(
      menu.hidden && !muted ? volume : 0,
      !!active,
      speed,
      Math.min(1, trafficState.visible / 10),
    );
    clock.dataset.signal = trafficState.phase;
    clock.dataset.vehicles = String(trafficState.visible);
    sun.target.position.set(x, height(x, z), z);
    if (!started || menu.hidden) riverTime.value += dt;
    const target = new T.Vector3(
      x,
      active ? height(x, z) + 1.55 : body.translation().y + 0.32,
      z,
    );
    if (!started && bento) {
      camera.position.set(-5, height(x, z) + 5.6, 4);
      camera.lookAt(31, height(x, z) + 8, -6);
    } else if (!started) {
      camera.position.set(x - 4.9, height(x, z) + 1.95, z + 4.4);
      camera.lookAt(x + 1.6, height(x, z) + 2.1, z - 6.7);
    } else {
      const d =
        mode === 1
          ? 4
          : mode === 2
            ? 14
            : active
              ? dist + speed * 0.08
              : dist * 0.65;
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
      draw(x, z, active ? yaw : yaw + orbit, chat.target(), nav.route?.points);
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
        Math.round(renderer.info.render.triangles / 1000) +
        "k tri · " +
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
